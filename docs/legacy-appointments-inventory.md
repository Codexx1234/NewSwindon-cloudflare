# Inventario de legacy de appointments

## Alcance

La funcionalidad de reservas no forma parte de las landings públicas ni debe reactivarse o exponerse. Este documento registra las referencias heredadas que permanecen por compatibilidad y delimita una retirada futura segura.

## Referencias encontradas

| Área                   | Referencia                                                                                     | Estado actual                                    | Riesgo de retirarla sin preparación                                      |
| ---------------------- | ---------------------------------------------------------------------------------------------- | ------------------------------------------------ | ------------------------------------------------------------------------ |
| Esquema Drizzle        | `drizzle/schema.ts`: enums, tabla `appointments` y tipos derivados                             | Persisten para compatibilidad de esquema         | Alto: rompería generación de tipos, migraciones o bases existentes       |
| Inicialización DB      | `server/db.ts`: creación idempotente de enums, tabla e índices de `appointments`               | Persisten durante el arranque                    | Alto: una eliminación incompleta podría dejar migraciones incompatibles  |
| Migraciones históricas | `drizzle/0005_clammy_squirrel_girl.sql`, `0006_mighty_cerise.sql`, `0007_glorious_mach_iv.sql` | Se conservan como historial inmutable            | Alto: no deben editarse; requieren una migración posterior explícita     |
| Repositorio DB         | `server/db.ts`: creación, lectura, actualización, borrado, disponibilidad y recordatorios      | Código interno legacy                            | Medio/alto: requiere eliminar llamadas, imports y pruebas conjuntamente  |
| Recordatorios          | `server/reminders.ts` y `server/reminders.test.ts`                                             | Job interno legacy, no expuesto en la UI pública | Medio: puede fallar el arranque o el scheduler si se retira parcialmente |
| Métricas               | Campo histórico `daily_metrics.appointmentBookings`                                            | Columna compatible en métricas                   | Medio: requiere decidir si se conserva como histórico o se migra         |
| Pruebas                | `server/db.appointments.test.ts` y `server/reminders.test.ts`                                  | Cubren código legacy                             | Medio: deben retirarse o reemplazarse junto con el código                |

## Comprobación de exposición

No se encontraron referencias de `appointment`, `appointments`, `booking`, `bookings`, `reserva` o `reservas` en `server/routers.ts`. La UI pública actual sólo ofrece formularios de contacto y no muestra rutas, botones ni procedimientos de reserva.

La búsqueda también confirma que las únicas menciones de reservas en la documentación operativa y arquitectónica son restricciones explícitas para no añadirlas o reactivarlas. No se modifica el esquema ni se ejecutan eliminaciones en esta fase.

## Condiciones para una retirada futura

La retirada debe realizarse como una tarea separada y versionada. Antes de tocar el esquema se necesita un backup verificable de producción, una ventana de mantenimiento o estrategia de despliegue compatible, una migración reversible o con plan de restauración, y una comprobación de que no existen consumidores externos de la tabla.

Después debe eliminarse de forma coordinada el esquema, los helpers de DB, el job de recordatorios, sus pruebas, los campos de métricas que ya no tengan valor histórico y cualquier documentación asociada. La validación mínima debe incluir migración sobre una copia restaurada, tests unitarios, arranque con base limpia, smoke, E2E de las landings y comprobación de que ninguna ruta pública o administrativa vuelve a exponer reservas.

> Decisión de esta fase: mantener el legacy aislado y no expuesto. No se eliminan tablas ni datos sin backup y migración dedicados.
