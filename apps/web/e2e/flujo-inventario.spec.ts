import { crearPresentacionWeb } from './soporte-catalogo';
import { expect, test, type Page } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';

function requerida(nombre: string): string {
  const valor = process.env[nombre];
  if (!valor) throw new Error(`Falta la variable de QA ${nombre}.`);
  return valor;
}

const evidencias = path.join(process.cwd(), 'test-results', 'evidencias');

function fechaBolivia(dias = 0) {
  const ahora = new Date(Date.now() + dias * 86400000);
  const partes = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/La_Paz',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(ahora);
  const porTipo = Object.fromEntries(partes.map((parte) => [parte.type, parte.value]));
  return `${porTipo.year}-${porTipo.month}-${porTipo.day}`;
}

async function confirmar(page: Page, boton: string) {
  const dialogo = page.getByRole('alertdialog');
  await expect(dialogo).toBeVisible();
  await dialogo.getByRole('button', { name: boton, exact: true }).click();
}

async function captura(page: Page, nombre: string) {
  await mkdir(evidencias, { recursive: true });
  await expect.poll(() => page.locator('img:visible').evaluateAll((imgs) => imgs.every((img) => img instanceof HTMLImageElement && img.complete && img.naturalWidth > 0))).toBeTruthy();
  await page.screenshot({
    path: path.join(evidencias, nombre),
    fullPage: true,
  });
}

test('muestra una portada profesional y protege el panel sin sesion', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('heading', { name: /Fiambres y embutidos ZAV/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /Acceso interno/ }).first()).toBeVisible();
  await expect(page.getByRole('heading', { name: '7 familias de productos ZAV.' })).toBeVisible();
  await captura(page, '01-inicio-redisenado.png');

  await page.goto('/panel');
  await expect(page).toHaveURL(/\/acceso\?error=sesion&codigo=401$/);
  await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible();
  await expect(page.locator('.mensaje-error[role="alert"]')).toContainText('HTTP 401');
  await expect(page.locator('.mensaje-error[role="alert"]')).toContainText('La sesión terminó o ya no es válida');
  await captura(page, '02-acceso-protegido-redisenado.png');
});

test('permite gestionar inventario desde módulos, modales y notificaciones', async ({ page }, testInfo) => {
  test.setTimeout(90_000);
  const identificador = requerida('QA_ADMIN_IDENTIFICADOR');
  const contrasena = requerida('QA_ADMIN_PASSWORD');
  const ejecucion = `${Date.now()}-${testInfo.retry}`;
  const productoCodigo = `QA-UI-${ejecucion}`;
  const loteCodigo = `QA-LOTE-${ejecucion}`;

  await page.goto('/acceso');
  await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible();
  await page.getByLabel('Identificador', { exact: true }).fill(identificador);
  await page.getByLabel('Contraseña', { exact: true }).fill(contrasena);
  await page.getByRole('button', { name: /Ingresar al sistema/ }).click();

  await expect(page).toHaveURL(url => url.pathname === '/panel');
  await expect(page.getByText('Sesión iniciada correctamente.',{exact:true})).toBeVisible();
  const modulos = page.getByRole('navigation', { name: 'Módulos del sistema', exact: true });
  await expect(page.getByRole('heading', { name: 'Resumen' })).toBeVisible();
  await expect(page.getByText('Trabaja por módulo')).toBeVisible();
  await expect(page.getByText('Condición actual')).toBeVisible();
  await captura(page, '03-dashboard-administrativo.png');
  await expect(page.getByText(/Lotes consultados:/)).toBeVisible();

  await crearPresentacionWeb(page,{codigo:productoCodigo,nombre:'Producto QA UI '+ejecucion});
  await expect(page.getByRole('heading',{name:'Catálogo',exact:true})).toBeVisible();
  await captura(page,'05-producto-registrado.png');

  await modulos.getByRole('link', { name: 'Lotes', exact: true }).click();
  await page.getByRole('button', { name: 'Nuevo lote' }).click();
  const modalLote = page.getByRole('dialog');
  const hoy = fechaBolivia();
  const manana = fechaBolivia(1);
  await modalLote.getByLabel('Buscar presentación en todo el catálogo').fill(productoCodigo);
  const opcion=modalLote.getByRole('group',{name:'Selección visual de presentaciones'}).getByRole('button',{name:new RegExp(productoCodigo)});
  await expect(modalLote.locator('select[name="productoId"]')).toHaveCount(0);
  await opcion.click();
  await expect(opcion).toHaveAttribute('aria-pressed','true');
  const codigoLoteCampo = modalLote.getByLabel('Código de lote');
  await expect(codigoLoteCampo).toHaveValue(new RegExp(`^TJ-ZAV-${productoCodigo}-${hoy.replaceAll('-', '')}-\\d{2,}$`));
  // Las fechas pueden recalcular el código sugerido; se fija el código QA al
  // final de la preparación del formulario para validar exactamente esa fila.
  await expect(modalLote.getByLabel('Fecha de elaboración')).toHaveValue(hoy);
  await expect(modalLote.getByLabel('Fecha de elaboración')).toHaveAttribute('max', hoy);
  await expect(modalLote.getByLabel('Fecha de registro')).toHaveValue(hoy);
  await expect(modalLote.getByLabel('Fecha de registro')).toHaveAttribute('readonly', '');
  await expect(modalLote.getByLabel('Fecha de vencimiento')).toHaveAttribute('min', manana);
  await modalLote.getByLabel('Fecha de elaboración').fill(fechaBolivia(1));
  expect(await modalLote.getByLabel('Fecha de elaboración').evaluate((el) => (el as HTMLInputElement).validity.rangeOverflow)).toBeTruthy();
  await modalLote.getByLabel('Fecha de elaboración').fill(hoy);
  await modalLote.getByLabel('Fecha de vencimiento').fill(fechaBolivia(-1));
  expect(await modalLote.getByLabel('Fecha de vencimiento').evaluate((el) => (el as HTMLInputElement).validity.rangeUnderflow)).toBeTruthy();
  await modalLote.getByLabel('Fecha de elaboración').fill(hoy);
  await modalLote.getByLabel('Fecha de vencimiento').fill(fechaBolivia(90));
  await modalLote.getByLabel('Cantidad inicial').fill('12');
  await codigoLoteCampo.fill(loteCodigo);
  await expect(codigoLoteCampo).toHaveValue(loteCodigo);
  await modalLote.getByRole('button', { name: 'Guardar lote e ingreso' }).click();
  await confirmar(page, 'Sí, registrar lote');

  await expect(page).toHaveURL(url => url.pathname === '/panel' && url.searchParams.get('vista') === 'lotes');
  await expect(page.getByRole('status').filter({hasText:'Lote e ingreso inicial registrados correctamente'})).toBeVisible();
  // La mutación y la consulta de la tabla son solicitudes distintas. Se recarga
  // la vista antes de validar la fila para evitar una carrera de refresco del RSC.
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Lotes', exact: true })).toBeVisible();
  await expect(page.getByRole('status').filter({hasText:'Lote e ingreso inicial registrados correctamente'})).toBeVisible();
  const filaLote = page.getByRole('row').filter({ has: page.getByRole('cell', { name: loteCodigo }) });
  await expect(filaLote).toBeVisible();
  await expect(filaLote).toContainText('RETENIDO');
  await expect(filaLote).toContainText('Producción y Almacenamiento');
  await captura(page, '06-lote-registrado.png');

  await modulos.getByRole('link', { name: 'Movimientos', exact: true }).click();
  await page.getByRole('button', { name: 'Nuevo traslado' }).click();
  const modalTraslado = page.getByRole('dialog');
  await modalTraslado.getByLabel('Buscar lote o producto en todo el inventario').fill(loteCodigo);
  await modalTraslado.getByLabel('Filtrar por condición del lote').selectOption('RETENIDO');
  const fichaTraslado=modalTraslado.getByRole('group',{name:'Selección visual de lotes'}).getByRole('button',{name:new RegExp(loteCodigo)});
  await expect(fichaTraslado).toContainText('RETENIDO');
  await fichaTraslado.click();
  await expect(fichaTraslado).toHaveAttribute('aria-pressed','true');
  await modalTraslado.getByLabel('Cantidad').fill('5');
  await modalTraslado.getByLabel('Origen').selectOption('PRODUCCION_ALMACENAMIENTO');
  await modalTraslado.getByLabel('Destino').selectOption('VENTA_DESPACHO');
  await expect(modalTraslado.getByLabel('Referencia',{exact:true})).toHaveValue('');
  await modalTraslado.getByRole('button',{name:'Generar',exact:true}).click();
  await expect(modalTraslado.getByLabel('Referencia',{exact:true})).toHaveValue(/^TR-\d{3,}$/);
  await expect(modalTraslado.locator('.traslado-saldos')).toContainText('Después del traslado: origen 7 · destino 5');
  await modalTraslado.getByLabel('Referencia',{exact:true}).fill(`QA-UI-TR-${ejecucion}`);
  await modalTraslado.getByRole('button', { name: 'Guardar traslado' }).click();
  await confirmar(page, 'Sí, registrar traslado');

  await expect(page).toHaveURL(url => url.pathname === '/panel' && url.searchParams.get('vista') === 'movimientos' && /^[0-9a-f-]+$/.test(url.searchParams.get('historialLoteId') ?? ''));
  await expect(page.getByRole('status').filter({hasText:'Traslado registrado correctamente'})).toBeVisible();
  const filaTraslado = page.getByRole('row')
    .filter({ has: page.getByRole('cell', { name: loteCodigo }) })
    .filter({ has: page.getByRole('cell', { name: 'TRASLADO' }) });
  await expect(filaTraslado).toBeVisible();
  await expect(filaTraslado.getByRole('cell', { name: 'Produccion y Almacenamiento' })).toBeVisible();
  await expect(filaTraslado.getByRole('cell', { name: 'Venta y Despacho' })).toBeVisible();
  await captura(page, '07-traslado-registrado.png');

  await modulos.getByRole('link', { name: 'Lotes', exact: true }).click();
  const filaLoteTrasladado = page.getByRole('row').filter({ has: page.getByRole('cell', { name: loteCodigo }) });
  await expect(filaLoteTrasladado.getByText('Producción y Almacenamiento')).toBeVisible();
  await expect(filaLoteTrasladado.getByText('7', { exact: true })).toBeVisible();
  await expect(filaLoteTrasladado.getByText('Venta y Despacho')).toBeVisible();
  await expect(filaLoteTrasladado.getByText('5', { exact: true })).toBeVisible();

  await modulos.getByRole('link', { name: 'Condiciones', exact: true }).click();
  await page.locator('.condicion-fila').filter({ hasText: loteCodigo }).getByRole('button', { name: 'Gestionar este lote' }).click();
  const modalCondicion = page.getByRole('dialog');
  const loteFijo=modalCondicion.getByRole('group',{name:'Lote seleccionado'});
  await expect(loteFijo).toContainText(loteCodigo);
  await expect(loteFijo).toContainText('RETENIDO');
  await modalCondicion.locator('select[name="accion"]').selectOption('liberar');
  await modalCondicion.locator('input[name="motivo"]').fill('QA UI: revisión completada');
  await modalCondicion.getByRole('button', { name: 'Guardar condición' }).click();
  await confirmar(page, 'Sí, guardar condición');

  await expect(page).toHaveURL(url => url.pathname === '/panel' && url.searchParams.get('vista') === 'condiciones' && /^[0-9a-f-]+$/.test(url.searchParams.get('historialCondicionLoteId') ?? ''));
  await expect(page.getByRole('status').filter({hasText:'Condición del lote actualizada correctamente'})).toBeVisible();
  const filaCondicion = page.locator('.condicion-fila').filter({ hasText: loteCodigo });
  await expect(filaCondicion.locator('.condicion-fila-acciones > span').getByText('LIBERADO', { exact: true })).toBeVisible();
  await expect(page.getByText('QA UI: revisión completada')).toBeVisible();
  await captura(page, '08-lote-liberado.png');

  await page.getByRole('button', { name: 'Gestionar condición' }).click();
  const modalBloqueo = page.getByRole('dialog');
  await modalBloqueo.getByLabel('Buscar lote o producto en todo el inventario').fill(loteCodigo);
  await modalBloqueo.getByLabel('Filtrar por condición del lote').selectOption('LIBERADO');
  const fichaBloqueo=modalBloqueo.getByRole('group',{name:'Selección visual de lotes'}).getByRole('button',{name:new RegExp(loteCodigo)});
  await expect(fichaBloqueo).toContainText('LIBERADO');
  await fichaBloqueo.click();
  await modalBloqueo.locator('select[name="accion"]').selectOption('bloquear');
  await modalBloqueo.locator('input[name="motivo"]').fill('QA UI: observación temporal');
  await modalBloqueo.getByRole('button', { name: 'Guardar condición' }).click();
  await confirmar(page, 'Sí, guardar condición');

  await expect(page.getByRole('status').filter({hasText:'Condición del lote actualizada correctamente'})).toBeVisible();
  await expect(page.locator('.condicion-fila').filter({ hasText: loteCodigo }).locator('.condicion-fila-acciones > span').getByText('BLOQUEADO', { exact: true })).toBeVisible();
  await expect(page.getByText('QA UI: observación temporal')).toBeVisible();
  await captura(page, '09-lote-bloqueado.png');

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Condiciones' })).toBeVisible();
  await expect(page.locator('.condicion-fila').filter({ hasText: loteCodigo }).locator('.condicion-fila-acciones > span').getByText('BLOQUEADO', { exact: true })).toBeVisible();
  await expect(page.getByText('QA UI: observación temporal')).toBeVisible();
  await captura(page, '10-condicion-persistente.png');

  await modulos.getByRole('link', { name: 'Distribución', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Distribución', exact: true })).toBeVisible();
  await expect(page.getByRole('application', { name: 'Mapa para seleccionar la ubicación de Venta y Despacho' })).toBeVisible();
  const zoomMapa = page.locator('.leaflet-bottom.leaflet-right .leaflet-control-zoom');
  await expect(zoomMapa).toBeVisible();
  await expect(page.locator('.leaflet-top.leaflet-left .leaflet-control-zoom')).toHaveCount(0);
  // Leaflet carga sus estilos de forma asíncrona: visible no implica posición final.
  await expect.poll(async () => {
    const cajaMapa = await page.getByRole('application', { name: 'Mapa para seleccionar la ubicación de Venta y Despacho' }).boundingBox();
    const cajaZoom = await zoomMapa.boundingBox();
    return Boolean(cajaMapa && cajaZoom
      && cajaZoom.x > cajaMapa.x + cajaMapa.width / 2
      && cajaZoom.y > cajaMapa.y + cajaMapa.height / 2);
  }, { message: 'Zoom situado en el cuadrante inferior derecho del mapa' }).toBe(true);
  await captura(page, '11-distribucion-mapa.png');

  await modulos.getByRole('link', { name: 'Resumen', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Resumen' })).toBeVisible();
  await expect(page.getByText('Trabaja por módulo')).toBeVisible();
  await captura(page, '12-dashboard-final.png');
});
