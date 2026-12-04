# Probar los filtros en vivo

El modo foto usa VisionCamera 5 y Skia para procesar los fotogramas antes de
mostrarlos. Comparte matrices de color, aberración cromática, grano, líneas,
viñeta y huella con la foto exportada. La intensidad cambia en pasos de 5 %.
El modo video usa VisionCamera en la compilación nativa y Expo Camera como
alternativa. VHS conserva la grabación original; Nightshot aplica su efecto
mediante una exportación nativa posterior. El decorado VHS del visor no se
incrusta en el archivo.

## Responsabilidades de los módulos

| Módulo                                      | Responsabilidad                                                                          |
| ------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `hooks/camera-controller`                   | Estado de sesión, permisos, temporizador y acciones de la interfaz.                      |
| `services/camera/cameraReadyGate.ts`        | Espera por eventos de disponibilidad, tiempo límite y cierre de sesión.                  |
| `services/photo`                            | Procesamiento y guardado de fotos; conservación del original ante fallos.                |
| `services/skia-photo`                       | Detección sobre imagen reducida, renderizado, JPEG y archivos temporales.                |
| `services/video`                            | Perfiles de captura, adaptación del grabador, exportación y guardado.                    |
| `hooks/paranormal-scan`                     | Análisis de una captura y acciones de tarjetas, con protección ante resultados antiguos. |
| `services/horror-card/evidenceCardCache.ts` | Una generación por selección; conserva archivos mientras compartir/guardar los utiliza.  |
| `services/api`                              | Transporte JSON con cancelación, tiempo límite global y cola ordenada de ajustes.        |

Los componentes muestran el estado; no exportan archivos ni realizan peticiones
HTTP. Las operaciones de guardado independientes de React reciben sus
dependencias para poder probar errores de almacenamiento sin cámara física.

## Calidad, rendimiento y recuperación

En Ajustes rápidos, **Calidad de video** permite elegir 720p (4 Mbps) o 1080p
(8 Mbps). Se mantiene 1080p como valor inicial; 720p reduce los píxeles que
Nightshot debe procesar. La cámara nativa solicita 30 FPS. Estos valores son
objetivos negociados por el dispositivo, no garantías de resolución o velocidad.
La calidad de video se conserva durante la sesión, no entre reinicios.

Las fotos estándar y altas solicitan aproximadamente 1600 × 1200 y
2048 × 1536 al sensor. Máxima conserva el objetivo UHD y exporta el filtro con
un lado máximo de 3072 px. El ajuste estándar prioriza velocidad cuando el
dispositivo lo permite. El tamaño negociado puede diferir.

La interfaz distingue preparación, captura, finalización, efectos y guardado.
Los controles quedan bloqueados hasta confirmar el guardado para evitar
exportaciones simultáneas y presión de memoria. No existe una cola persistente
de trabajos en segundo plano: cerrar el proceso durante una exportación puede
interrumpirla.

Si falla un efecto, se intenta guardar el original y se informa de ello. Si
falla la galería, se conserva el original temporal y se limpia el derivado.
Todavía no hay una pantalla de recuperación de temporales. No se borran
originales antes de recibir la confirmación de la galería.

Los registros locales `[Capture]` separan sensor, filtro, finalización,
exportación Nightshot y galería; no incluyen imágenes ni rutas. Las mediciones
de `tests/capture-benchmark.android.json` corresponden al 20 de noviembre de
2026 y no validan los cambios posteriores. Medir de nuevo en un Android real
con videos equivalentes de 10 segundos, 720p/1080p y Nightshot/VHS.

Los ajustes remotos del backend siguen en memoria y son compartidos por los
clientes de una misma instancia. La cola del cliente evita escrituras fuera de
orden y una respuesta inicial tardía no reemplaza ajustes ya modificados.

## Instalar en Android

Se necesita una compilación de desarrollo; Expo Go no contiene estos módulos.
El perfil `development` ya está definido en `eas.json`.

```sh
npx eas-cli@latest login
npx eas-cli@latest build --profile development --platform android
```

En la primera compilación, EAS solicitará vincular el proyecto y configurar su
identificador Android. Instala el APK que entregue EAS y luego inicia Metro:

```sh
npx expo start --dev-client
```

Para iOS, usa `--platform ios` y configura la firma/dispositivo mediante EAS.
Referencias: [development builds de Expo](https://docs.expo.dev/develop/development-builds/introduction/)
y [Skia en VisionCamera](https://visioncamera.margelo.com/docs/skia-frame-processors).

## Validación

### Comprobación en Android del 3 de diciembre de 2026

En el HONOR RKY-LX3 (Android 14, APK de desarrollo) se comprobó el arranque
sin ExpoSharing nativo y el guardado de POSEÍDO, SONRISA y ESPECTRO. Los tres
efectos se inspeccionaron en la vista previa de la foto guardada; el seguimiento
en vivo también se observó sobre rostros mostrados en otra pantalla. Esto no
sustituye una evaluación de precisión con movimiento y distintos rostros.

Las tres capturas consecutivas con ORIGINAL y efecto facial registraron:

| Efecto | Sensor | Procesamiento | Galería | Suma de etapas |
| --- | ---: | ---: | ---: | ---: |
| POSEÍDO | 1016 ms | 2257 ms | 383 ms | 3656 ms |
| SONRISA | 766 ms | 1375 ms | 263 ms | 2404 ms |
| ESPECTRO | 832 ms | 1511 ms | 287 ms | 2630 ms |

Son muestras de desarrollo con escenas distintas, no un benchmark comparativo
ni tiempos garantizados. Se retiraron los diagnósticos temporales de rostros.
También se grabó y guardó un clip corto en modo VHS: 1433 ms de finalización
y 717 ms de galería (2150 ms entre ambas etapas). Esa prueba conserva el video
original y no mide la exportación de Nightshot. Lint, TypeScript y las 106
pruebas del monorepo (97 frontend, 9 backend) pasaron.
El visor foto usa FPS automático para permitir mayor exposición; no se aplicó
una corrección artificial de brillo al renderizado. La mejora en poca luz aún
requiere comparar la misma escena y posición del teléfono con ambas políticas.

Los resultados del procesador incluyen si realmente se aplicó un efecto facial.
Si no se detecta rostro, se conserva el filtro de color y se informa que la foto
se guardó sin efecto facial. Se validaron proporciones verticales, rotaciones,
espejo y restauración del canvas ante errores con Skia real.

```sh
npm run lint
npm run typecheck
npm test
```

Las pruebas usan Skia/CanvasKit real para comparar píxeles de ambas rutas de
renderizado, con cuatro orientaciones, espejo y distintas intensidades. No
sustituyen una prueba de cámara en Android/iOS ni miden FPS.

En un teléfono, revisar:

- NOIR completamente gris al 100 %, y color original al 0 % con la huella desactivada.
- Cambios de intensidad antes de capturar; comparar el visor con la foto guardada.
- VHS, IR nocturno y posición de la huella en ambas cámaras.
- Espejo frontal activado/desactivado, flash, linterna y regreso desde segundo plano.
- Cambio foto/video, grabación con audio y regreso al modo foto.
- Fluidez y temperatura durante varios minutos, especialmente con VHS.

El visor fotográfico deja los FPS a la exposición automática del dispositivo:
en poca luz puede reducir la fluidez para recibir más luz por fotograma. No se
fuerza 30 FPS como en video. El visor Android solicita fotogramas RGB de 640 × 480;
la ruta Skia de iOS solicita 960 × 720, con texturas calculadas en las coordenadas
de exportación de 2048 px. Son objetivos, no mediciones de rendimiento. El sensor
puede negociar otras resoluciones. La exposición,
flash y procesamiento fotográfico del dispositivo pueden producir diferencias
respecto al video del visor aun usando el mismo filtro.
