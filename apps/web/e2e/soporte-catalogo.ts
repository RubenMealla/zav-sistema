import { expect, type Page, type Locator } from "@playwright/test";

export async function elegirCatalogo(editor:Locator, etiqueta:string, nombre:string) {
  const control=editor.getByRole("button",{name:etiqueta,exact:true});
  await control.click();
  await editor.getByRole("group",{name:"Opciones de "+etiqueta,exact:true}).getByRole("button",{name:nombre,exact:true}).click();
  await expect(control).toContainText(nombre);
}

export async function guardarCatalogo(page: Page) {
  await page
    .locator(".catalogo-editor")
    .getByRole("button", { name: "Guardar cambios", exact: true })
    .click();
  const confirmacion = page.getByRole("alertdialog", {
    name: "Guardar catálogo",
  });
  await expect(confirmacion).toBeVisible();
  await confirmacion
    .getByRole("button", { name: "Guardar cambios", exact: true })
    .click();
  await expect(
    page
      .getByRole("status")
      .filter({ hasText: "Catálogo actualizado correctamente." }),
  ).toBeVisible();
  await expect(page.getByRole("region", { name: /catálogo/ })).toHaveCount(0);
}
export async function crearPresentacionWeb(
  page: Page,
  {
    codigo,
    nombre,
    precio = "18.50",
    peso = "250",
  }: { codigo: string; nombre: string; precio?: string; peso?: string },
) {
  await page.goto("/panel?vista=catalogo");
  await page
    .getByRole("button", { name: "Productos", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Crear producto", exact: true })
    .click();
  let editor = page.getByRole("region", { name: "Crear catálogo" });
  await elegirCatalogo(editor,"Familia","Salchichas");
  await editor.getByLabel("Nombre", { exact: true }).fill(nombre);
  await guardarCatalogo(page);
  await page
    .getByRole("button", { name: "Presentaciones", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Crear presentación", exact: true })
    .click();
  editor = page.getByRole("region", { name: "Crear catálogo" });
  await elegirCatalogo(editor,"Familia","Salchichas");
  await elegirCatalogo(editor,"Producto comercial",nombre);
  await editor.getByLabel("Código SKU", { exact: true }).fill(codigo);
  await editor
    .getByLabel("Presentación", { exact: true })
    .selectOption("Paquete");
  await editor
    .getByLabel("Tipo de empaque", { exact: true })
    .selectOption("Bolsa");
  await editor.getByLabel("Peso (gramos)", { exact: true }).fill(peso);
  await editor.getByLabel("Precio (Bs)", { exact: true }).fill(precio);
  await editor
    .getByRole("combobox", { name: "Precio y presentación", exact: true })
    .selectOption("VALIDADO");
  await guardarCatalogo(page);
  await page.getByLabel("Buscar", { exact: true }).fill(codigo);
  await expect(page.getByRole("row").filter({ hasText: codigo })).toBeVisible();
}
