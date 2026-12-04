# Grünbeck softliQ

Descalcificadores Grünbeck softliQ vía nube: sal, consumo, regeneración

## Instalación

1. En Gladys, abra **Integraciones** y después la tienda de integraciones externas.
2. Busque **Grünbeck softliQ** y pulse **Instalar**.
3. Espere a que el contenedor arranque.

## Configuración

Abra la pestaña **Configuración** e introduzca el correo y la contraseña de su cuenta Grünbeck (aplicación softliQ). Opcionalmente ajuste el intervalo de actualización (mínimo un minuto) y el umbral de alerta de sal baja, en días. El botón **Probar la conexión** inicia sesión y cuenta sus descalcificadores. La integración usa solo la **nube** de Grünbeck; no se lee nada en la red local.

## Uso

Cada descalcificador de su cuenta se convierte en un dispositivo con: autonomía de sal (días), capacidad restante (%), contador de agua descalcificada, número de regeneraciones y regeneración en curso. Añádalos a sus paneles y escenas.

### Escenas y paneles

- **Disparadores**: _Regeneración iniciada_, _Regeneración terminada_, _Sal casi agotada_ (autonomía igual o inferior al umbral). Cada uno se filtra por descalcificador.
- **Acciones**: _Actualizar los descalcificadores_ e _Iniciar una regeneración_.
- **Widget**: _Descalcificador_ muestra la autonomía de sal, la capacidad restante, el estado de la regeneración y un botón de actualización.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad de Gladys](https://community.gladysassistant.com) o abra una incidencia en el [repositorio de GitHub](https://github.com/gboulvin/gladys-grunbeck-softliq/issues). Esta integración no es de Grünbeck.
