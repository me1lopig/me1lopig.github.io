He rehecho esta web desde cero. La idea es sencilla: reunir en un solo sitio las aplicaciones de cálculo geotécnico que voy desarrollando y contar de vez en cuando cómo están hechas.

## Qué vas a encontrar

- **Proyectos**: aplicaciones en Python y Streamlit para cimentaciones, pilotes, taludes, consolidación y tratamiento de ensayos de campo. Algunas tienen una demo que se puede usar directamente en el navegador.
- **Blog**: notas técnicas sobre los métodos de cálculo, las normas en las que se basan y las decisiones de programación detrás de cada herramienta.
- **Investigación**: líneas de trabajo y, cuando las haya, publicaciones y charlas.

## Cómo están hechas las herramientas

Casi todas siguen la misma estructura:

1. Un **motor de cálculo** en Python puro, sin dependencias de la interfaz.
2. Una **interfaz** en Streamlit que solo recoge datos y presenta resultados.
3. Un conjunto de **pruebas** con `pytest` que comprueba el motor con casos conocidos.

Separar así el cálculo de la interfaz permite revisar las fórmulas sin ruido, reutilizarlas en otros proyectos y cambiar la presentación sin miedo a romper los resultados.

```python
# El motor no sabe nada de Streamlit
def tension_admisible(q_hundimiento: float, coef_seguridad: float = 3.0) -> float:
    """Tensión admisible a partir de la carga de hundimiento."""
    if coef_seguridad <= 0:
        raise ValueError("El coeficiente de seguridad debe ser positivo")
    return q_hundimiento / coef_seguridad
```

> Las herramientas son de ayuda al cálculo. No sustituyen el criterio de un técnico competente ni la comprobación de cada caso con la normativa vigente.

Si te resultan útiles o encuentras un error, abre una incidencia en el repositorio correspondiente o escríbeme.
