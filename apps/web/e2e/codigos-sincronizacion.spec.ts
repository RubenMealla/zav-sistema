import { test, expect, type APIRequestContext, type Page } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { guardarCatalogo, elegirCatalogo } from './soporte-catalogo';
const API = process.env.API_BASE_URL ?? 'http://127.0.0.1:3001';
async function login(request: APIRequestContext, rol = 'ADMIN') {
  const r = await request.post(`${API}/api/v1/auth/login`, { data: { identificador: process.env[`QA_${rol}_IDENTIFICADOR`], contrasena: process.env[`QA_${rol}_PASSWORD`] } });
  expect(r.status()).toBe(200);
  return r.json();
}
async function entrar(page: Page, token: string) {
  await page.context().addCookies([{ name: 'zav_acceso', value: token, domain: '127.0.0.1', path: '/', httpOnly: true, sameSite: 'Lax' }]);
}
test('sugiere SKU, preserva el código físico de lote y busca presentaciones creadas después de abrir el formulario', async ({ page, request }) => {
  const admin = await login(request);
  await entrar(page, admin.accessToken);
  const headers = { Authorization: `Bearer ${admin.accessToken}` };
  const codigo = `SYNC-${Date.now()}`;
  const nuevo = await request.post(`${API}/api/v1/productos`, { headers, data: { codigo, nombre: codigo, familia: 'Salchichas', presentacion: 'Paquete QA', pesoGramos: 500, precioBob: '10.00', validacionComercial: 'VALIDADO' } });
  expect(nuevo.status()).toBe(201);
  await page.goto('/panel?vista=catalogo');
  await page.getByRole('button', { name: 'Presentaciones', exact: true }).click();
  await page.getByRole('button', { name: 'Crear presentación' }).click();
  const editor = page.getByRole('region', { name: 'Crear catálogo' });
  await elegirCatalogo(editor,'Familia','Salchichas');
  await expect(editor.getByLabel('Código SKU')).toHaveValue(/^SAL-\d+$/);
  const sku = await editor.getByLabel('Código SKU').inputValue();
  await elegirCatalogo(editor,'Producto comercial',codigo);
  await editor.getByLabel('Presentación', { exact: true }).selectOption('Paquete');
  await editor.getByLabel('Tipo de empaque').selectOption('Bolsa');
  await editor.getByLabel('Peso (gramos)').fill('250');
  await editor.getByLabel('Precio (Bs)').fill('5.50');
  await guardarCatalogo(page);
  await page.getByLabel('Buscar', { exact: true }).fill(sku);
  await expect(page.getByRole('row').filter({ hasText: sku })).toBeVisible();

  await page.goto('/panel?vista=lotes');
  await page.getByRole('button', { name: 'Nuevo lote' }).click();
  const modal = page.getByRole('dialog');
  const posterior = await request.post(`${API}/api/v1/productos`, { headers, data: { codigo: `${codigo}-DOS`, nombre: `${codigo} posterior`, familia: 'Salchichas', presentacion: 'Unidad', pesoGramos: 100, precioBob: '3.00' } });
  expect(posterior.status()).toBe(201);
  const producto = await posterior.json();
  await modal.getByLabel('Buscar presentación en todo el catálogo').fill(`${codigo} posterior`);
  await expect(modal.locator('select[name="productoId"]')).toHaveCount(0);
  await modal.getByLabel('Filtrar por familia').selectOption({label:'Salchichas'});
  const tarjeta = modal.getByRole('group', { name: 'Selección visual de presentaciones' }).getByRole('button', { name: /posterior/ });
  await expect(tarjeta).toContainText('Salchichas');
  await tarjeta.click();
  await expect(modal.locator('input[name="productoId"]')).toHaveValue(producto.id);
  await expect(tarjeta).toHaveAttribute('aria-pressed','true');
  await expect(modal.getByLabel('Código de lote')).toHaveValue(new RegExp(`^TJ-ZAV-${codigo}-DOS-\\d{8}-01$`));
  await modal.getByLabel('Código de lote').fill('ETIQUETA-FISICA-123');
  await modal.getByLabel('Fecha de elaboración').fill('2026-01-01');
  await modal.getByLabel('Cantidad inicial').click();
  await expect(modal.getByLabel('Código de lote')).toHaveValue('ETIQUETA-FISICA-123');
  await modal.getByRole('button', { name: 'Regenerar' }).click();
  await expect(modal.getByLabel('Código de lote')).toHaveValue(`TJ-ZAV-${codigo}-DOS-20260101-01`);
});

test('un pedido del contrato móvil aparece y cambia de estado en una web ya abierta; stock compartido se actualiza sin recargar', async ({ page, request }) => {
  test.setTimeout(120000);
  const admin = await login(request), vendedor = await login(request, 'VENDEDOR');
  const at = { Authorization: `Bearer ${admin.accessToken}` }, vt = { Authorization: `Bearer ${vendedor.accessToken}` };
  const post = async (ruta: string, data: unknown, headers = at) => {
    const r = await request.post(`${API}/api/v1/${ruta}`, { headers, data });
    expect(r.status(), await r.text()).toBe(201);
    return r.json();
  };
  const codigo = `CRUZADO-${Date.now()}`;
  const producto = await post('productos', { codigo, nombre: codigo, familia: 'QA sincronización', presentacion: 'Unidad QA', pesoGramos: 100, precioBob: '5.00', validacionComercial: 'VALIDADO' });
  const lote = await post('lotes', { operacionClave: randomUUID(), productoId: producto.id, codigo: `L-${codigo}`, elaboradoEl: '2026-01-01', venceEl: '2099-01-01', cantidadInicial: 20, ubicacionCodigo: 'PRODUCCION_ALMACENAMIENTO' });
  await post(`lotes/${lote.id}/liberar`, { operacionClave: randomUUID(), motivo: 'Ensayo de sincronización' });
  await post('movimientos/traslado', { operacionClave: randomUUID(), loteId: lote.id, cantidad: 20, origenCodigo: 'PRODUCCION_ALMACENAMIENTO', destinoCodigo: 'VENTA_DESPACHO' });
  const cliente = await post('clientes', { nombre: codigo, direccion: 'Dirección sintética QA', latitud: -21.53, longitud: -64.73 }, vt);
  await entrar(page, admin.accessToken);
  await page.clock.install();
  await page.goto('/panel?vista=pedidos');
  const pedido = await post('pedidos', { clienteId: cliente.id, detalles: [{ productoId: producto.id, cantidad: 3 }] }, vt);
  await page.clock.runFor(31000);
  const fila = page.getByRole('row').filter({ hasText: codigo });
  await expect(fila).toContainText('REGISTRADO');
  await page.goto('/panel?vista=venta-directa');
  const cantidad = page.getByLabel(`Cantidad ${codigo}`, { exact: true });
  await expect(cantidad).toBeVisible();
  const tarjeta = cantidad.locator('../..');
  await expect(tarjeta).toContainText('17');
  await post(`pedidos/${pedido.id}/cancelacion`, { motivo: 'Ensayo de actualización cruzada' }, vt);
  await page.clock.runFor(31000);
  await expect(tarjeta).toContainText('20');
  const libre = await request.get(`${API}/api/v1/pedidos/disponibilidad`, { headers: vt });
  expect((await libre.json()).items.find((p: { productoId: string }) => p.productoId === producto.id).cantidadDisponible).toBe(20);
  await page.goto('/panel?vista=pedidos&pedidoEstado=CANCELADO');
  await expect(page.getByRole('row').filter({ hasText: codigo })).toContainText('CANCELADO');
});


test('busca un lote por producto y condición en los dos historiales y los modales', async ({page,request})=>{
  const admin=await login(request);
  const headers={Authorization:`Bearer ${admin.accessToken}`};
  const codigo=`SELECTOR-${Date.now()}`;
  const producto=await request.post(API+'/api/v1/productos',{headers,data:{codigo,nombre:`Producto ${codigo}`,familia:'QA selectores',presentacion:'Unidad QA',pesoGramos:100,precioBob:'5.00',validacionComercial:'VALIDADO'}});
  expect(producto.status()).toBe(201);
  const p=await producto.json();
  const registro=await request.post(API+'/api/v1/lotes',{headers,data:{operacionClave:randomUUID(),productoId:p.id,codigo:'L-'+codigo,elaboradoEl:'2026-01-01',venceEl:'2099-01-01',cantidadInicial:3,ubicacionCodigo:'PRODUCCION_ALMACENAMIENTO'}});
  expect(registro.status()).toBe(201);
  const lote=await registro.json();
  await entrar(page,admin.accessToken);
  for(const [vista,boton,historial] of [['condiciones','Gestionar condición','Ver historial de condición'],['movimientos','Nuevo traslado','Ver historial del lote']]){
    await page.goto('/panel?vista='+vista);
    const filtro=page.locator('form.filtro-historial');
    await filtro.getByLabel('Buscar lote o producto en todo el inventario').fill(codigo);
    await filtro.getByLabel('Filtrar por condición del lote').selectOption('RETENIDO');
    if(vista==='condiciones'){
      await expect(filtro.locator('select[name="historialCondicionLoteId"]')).toHaveCount(0);
      const control=filtro.getByRole('button',{name:historial,exact:true});
      await control.click();
      const ficha=filtro.getByRole('group',{name:'Opciones de lotes'}).getByRole('button',{name:new RegExp('L-'+codigo)});
      await expect(ficha.locator('.catalogo-miniatura')).toBeVisible();
      await expect(ficha.locator('.badge-ambar')).toHaveText('RETENIDO');
      await ficha.click();
      await expect(control).toHaveAttribute('aria-expanded','false');
      await expect(filtro.locator('input[name="historialCondicionLoteId"]')).toHaveValue(lote.id);
      await filtro.getByRole('button',{name:'Consultar',exact:true}).click();
    }else{
      await filtro.getByLabel('Filtrar por familia').selectOption({label:'QA selectores'});
      const fila=filtro.getByRole('row').filter({hasText:'L-'+codigo});
      await expect(fila).toContainText('QA selectores');
      await expect(fila.locator('.badge-ambar')).toHaveText('RETENIDO');
      await expect(fila.locator('.catalogo-miniatura')).toBeVisible();
      await expect(filtro.locator('select[name="historialLoteId"]')).toHaveCount(0);
      const region=filtro.getByRole('region',{name:'Lotes para consultar'});
      for(const width of [1366,390]){
        await page.setViewportSize({width,height:800});
        await expect(region).toBeVisible();
        expect(await region.evaluate(el=>el.getBoundingClientRect().right<=document.documentElement.clientWidth+1)).toBeTruthy();
        expect(await fila.evaluate(el=>el.scrollHeight<=el.clientHeight+1)).toBeTruthy();
      }
      await page.setViewportSize({width:1366,height:800});
      await fila.getByRole('button',{name:'Consultar L-'+codigo,exact:true}).click();
    }
    await expect(page).toHaveURL(url=>url.searchParams.get(vista==='condiciones'?'historialCondicionLoteId':'historialLoteId')===lote.id);
    await page.getByRole('button',{name:boton,exact:true}).click();
    const modal=page.getByRole('dialog');
    await modal.getByLabel('Buscar lote o producto en todo el inventario').fill(codigo);
    const tarjeta=modal.getByRole('group',{name:'Selección visual de lotes'}).getByRole('button',{name:new RegExp('L-'+codigo)});
    await tarjeta.click();
    await expect(tarjeta).toHaveAttribute('aria-pressed','true');
    expect(await tarjeta.evaluate(el=>el.scrollHeight<=el.clientHeight+1)).toBeTruthy();
    await expect(modal.locator('select[name="loteId"]')).toHaveCount(0);
    if(vista==='movimientos'){
      const referencia=modal.getByLabel('Referencia',{exact:true});
      await expect(referencia).toHaveValue('');
      await modal.getByRole('button',{name:'Generar',exact:true}).click();
      await expect(referencia).toHaveValue(/^TR-\d{3,}$/);
      await referencia.fill('REFERENCIA-QA');
      await expect(referencia).toHaveValue('REFERENCIA-QA');
      await referencia.clear();
      await expect(referencia).toHaveValue('');
    }
    await modal.getByRole('button',{name:'Cerrar ventana'}).click();
  }
});
