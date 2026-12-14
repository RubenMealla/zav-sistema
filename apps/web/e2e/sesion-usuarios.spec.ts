import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';

test('login, aviso único, renovación por actividad y regreso desde sitio público',async({page})=>{
  await page.goto('/acceso');
  await page.getByLabel('Identificador',{exact:true}).fill(process.env.QA_ADMIN_IDENTIFICADOR!);
  await page.getByLabel('Contraseña',{exact:true}).fill(process.env.QA_ADMIN_PASSWORD!);
  await page.getByRole('button',{name:'Ingresar al sistema'}).click();
  await expect(page.getByRole('heading',{name:'Resumen',exact:true})).toBeVisible();
  await expect(page.getByText('Sesión iniciada correctamente.',{exact:true})).toBeVisible();
  await expect(page.getByText('Sesión iniciada correctamente.',{exact:true})).toHaveCount(0,{timeout:12000});
  const renovacion=page.waitForResponse(r=>r.url().endsWith('/api/sesion/renovar')&&r.request().method()==='POST');
  await page.getByRole('button',{name:'Actualizar datos del panel'}).click();
  expect((await renovacion).status()).toBe(204);
  await expect(page.getByText('Sesión iniciada correctamente.',{exact:true})).toHaveCount(0);
  await page.getByRole('link',{name:/Ir al sitio público/}).click();
  await page.getByRole('link',{name:/Volver al panel/}).first().click();
  await expect(page.getByRole('heading',{name:'Resumen',exact:true})).toBeVisible();
});
test('usuarios y clientes: permisos, cambio de contraseña y revocación',async({request})=>{
  const api='http://127.0.0.1:3001/api/v1';
  const login=(identificador:string,contrasena:string)=>request.post(api+'/auth/login',{data:{identificador,contrasena}});
  const r=await login(process.env.QA_ADMIN_IDENTIFICADOR!,process.env.QA_ADMIN_PASSWORD!);
  expect(r.status()).toBe(200);
  const admin={Authorization:'Bearer '+(await r.json()).accessToken};
  for (const ruta of ['admin/usuarios','clientes']) {
    const base = api+'/'+ruta+'?activo=todos&page=1&limit=20';
    const normal = await request.get(base,{headers:admin});
    expect(normal.status()).toBe(200);
    for (const q of ['','%20%20']) {
      const vacia = await request.get(base+'&q='+q,{headers:admin});
      expect(vacia.status()).toBe(200);
      expect(await vacia.json()).toEqual(await normal.json());
    }
  }
  const identificador='ensayo.'+randomUUID(), anterior=randomUUID(), nueva=randomUUID();
  const creado=await request.post(api+'/admin/usuarios',{headers:admin,data:{nombre:'Vendedor de ensayo',identificador,contrasena:anterior,rol:'VENDEDOR'}});
  expect(creado.status()).toBe(201);
  const usuario=await creado.json();
  expect(usuario).not.toHaveProperty('contrasena_hash');
  expect(usuario).not.toHaveProperty('contrasenaHash');
  try{
    const l=await login(identificador,anterior);expect(l.status()).toBe(200);
    const token={Authorization:'Bearer '+(await l.json()).accessToken};
    expect((await request.get(api+'/admin/usuarios',{headers:token})).status()).toBe(403);
    expect((await request.get(api+'/clientes',{headers:admin})).status()).toBe(200);
    expect((await request.post(api+'/clientes',{headers:admin,data:{}})).status()).toBe(403);
    expect((await request.post(api+'/auth/renovar',{headers:token})).status()).toBe(200);
    expect((await request.patch(api+'/admin/usuarios/'+usuario.id,{headers:admin,data:{contrasena:nueva}})).status()).toBe(200);
    expect((await request.get(api+'/auth/me',{headers:token})).status()).toBe(401);
    expect((await login(identificador,anterior)).status()).toBe(401);
    expect((await login(identificador,nueva)).status()).toBe(200);
  }finally{
    expect((await request.patch(api+'/admin/usuarios/'+usuario.id,{headers:admin,data:{activo:false}})).status()).toBe(200);
  }
});


test('acciones de usuario en el panel sin cambiar rol ni credenciales', async ({page,request})=>{
  const api=process.env.API_BASE_URL??'http://127.0.0.1:3001';
  const r=await request.post(api+'/api/v1/auth/login',{data:{identificador:process.env.QA_ADMIN_IDENTIFICADOR,contrasena:process.env.QA_ADMIN_PASSWORD}});
  expect(r.status()).toBe(200);
  const token=(await r.json()).accessToken;
  const headers={Authorization:'Bearer '+token};
  const identificador='acciones.'+randomUUID();
  const alta=await request.post(api+'/api/v1/admin/usuarios',{headers,data:{identificador,nombre:'Usuario acciones QA',rol:'VENDEDOR',contrasena:randomUUID()}});
  expect(alta.status()).toBe(201);
  const usuario=await alta.json();
  try{
    await page.context().addCookies([{name:'zav_acceso',value:token,domain:'127.0.0.1',path:'/',httpOnly:true,sameSite:'Lax'}]);
    await page.goto('/panel?vista=usuarios');
    await page.getByLabel('Buscar',{exact:true}).fill(identificador);
    const fila=page.getByRole('row').filter({hasText:identificador});
    await fila.getByRole('button',{name:'Detalles',exact:true}).click();
    const detalle=page.getByRole('dialog',{name:'Detalles del usuario'});
    await expect(detalle).toContainText(identificador);
    await expect(detalle).toContainText('Vendedor');
    await detalle.getByRole('button',{name:'Cerrar ventana'}).click();
    await fila.getByRole('button',{name:'Desactivar',exact:true}).click();
    await page.getByRole('button',{name:'Confirmar desactivación'}).click();
    await expect(fila.getByRole('button',{name:'Activar',exact:true})).toBeVisible();
    await fila.getByRole('button',{name:'Activar',exact:true}).click();
    await page.getByRole('button',{name:'Confirmar activación'}).click();
    await expect(fila.getByRole('button',{name:'Desactivar',exact:true})).toBeVisible();
    await page.getByLabel('Buscar',{exact:true}).fill(process.env.QA_ADMIN_IDENTIFICADOR!);
    await expect(page.getByRole('row').filter({hasText:process.env.QA_ADMIN_IDENTIFICADOR!}).getByRole('button',{name:'Desactivar',exact:true})).toBeDisabled();
  }finally{
    await request.patch(api+'/api/v1/admin/usuarios/'+usuario.id,{headers,data:{activo:false}});
  }
});
