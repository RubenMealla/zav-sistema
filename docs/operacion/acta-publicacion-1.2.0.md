# Acta de publicación ZAV 1.2.0

**Estado: preparada, no integrada ni publicada.** Autorización del propietario: 14/12/2026. Rama `mantenimiento/compilacion-android-reproducible`, PR #79. Conservar rama y evidencias. Versión estable prevista 1.2.0, build Android/iOS 10112, contrato v1.

## Controles previos

- Candidata 64bb89118558f7139b824c25b10fde03499a7ff9: propietario confirmó web y API locales; API 49356020179, web 49356020222, móvil 49356020193, seguridad 49356020219 y dependencias 49356020196 aprobadas. APK QA 49356020218 pendiente al revisar. No atribuir resultados al SHA estable hasta comprobarlo.
- Main previo fe70f7e4216d0734979c40d1b17ff201ec083fdc; rama de respaldo `respaldo/main-1.1.1-20261214`. Bundle Git completo y ensayo de restauración previstos en Actions.
- No se modificaron migraciones ni entidades de base de datos; no se ejecutarán migraciones nuevas. Sesiones antiguas requerirán autenticación nuevamente tras desplegar.
- Render producción srv-das2iq3ncjis73fk6pc0, rama main, despliegue previo dep-dcfbj8qvcj2c73cmkfog. Vercel producción previo dpl_3ZNURrb6g9sCmYkNUfhPdFzaN9vJ, main. Mantener variables y destinos ya configurados; QA nunca se promueve a producción.
- Neon producción proyecto fancy-darkness-96751098, rama br-dry-hat-b6mxo2xi, base neondb; QA proyecto independiente steep-math-50265570, rama br-polished-scene-b6tqxy4w. Snapshot de producción rechazado por ser rama no raíz; copia nueva rechazada por límite de 10 ramas. Copia previa br-divine-pond-b6ptsbmw legible, 12 de 18 tablas idénticas; 6 difieren. Se requiere respaldo vigente verificable antes de integrar. No borrar evidencia ni alterar plan.

## Cierre pendiente

Confirmar respaldo de datos vigente, bundle Git y CI por SHA; integrar con merge commit; conservar referencias; verificar Render y Vercel contra el nuevo SHA main y Neon production sin escrituras sintéticas. Comprobar salud, versión, OpenAPI y APK de canal release firmado por Actions con identidad de paquete, firma compatible y SHA-256. Crear etiqueta anotada y Release estable únicamente después de verificaciones. Registrar identificadores definitivos y enlace real al APK.
