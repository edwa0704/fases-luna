import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm'
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '../config/supabase-config.js'

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)

// 📊 CARGAR DATOS
async function cargarDatos() {
  const { data, error } = await supabase
    .from('detecciones')
    .select('*')

  if (error) {
    console.error('Error:', error)
    return
  }

  procesarDatos(data)
}

// 🧠 AGRUPAR POR FASE
function procesarDatos(datos) {
  const fases = {}

  datos.forEach(d => {
    if (!fases[d.fase_detectada]) {
      fases[d.fase_detectada] = {
        tiempos: [],
        confianzas: [],
        imagen: d.imagen_base64
      }
    }

    fases[d.fase_detectada].tiempos.push(d.tiempo_ms)
    fases[d.fase_detectada].confianzas.push(d.confianza)
  })

  mostrarResultados(fases)
}

// 📈 CALCULAR ESTADÍSTICAS (8 DATOS)
function calcularStats(valores) {
  const n = valores.length

  const promedio = valores.reduce((a, b) => a + b, 0) / n

  const desviacionMedia = valores.reduce((a, b) =>
    a + Math.abs(b - promedio), 0) / n

  const varianza = valores.reduce((a, b) =>
    a + Math.pow(b - promedio, 2), 0) / n

  const desviacion = Math.sqrt(varianza)

  return {
    promedio: promedio.toFixed(2),
    desviacionMedia: desviacionMedia.toFixed(2),
    varianza: varianza.toFixed(2),
    desviacion: desviacion.toFixed(2)
  }
}

// 🧠 ANÁLISIS AUTOMÁTICO
function generarAnalisis(promedio) {
  promedio = parseFloat(promedio)

  if (promedio < 60) {
    return "Alto rendimiento: tiempos bajos y estables."
  } else if (promedio < 75) {
    return "Rendimiento aceptable con variabilidad."
  } else {
    return "Rendimiento variable, posible mejora del modelo."
  }
}

// 🖥️ MOSTRAR RESULTADOS
function mostrarResultados(fases) {
  const contenedor = document.getElementById('contenedor')
  contenedor.innerHTML = '' // evita duplicados

  Object.keys(fases).forEach(fase => {
    const datos = fases[fase]

    const statsTiempo = calcularStats(datos.tiempos)
    const statsConfianza = calcularStats(datos.confianzas)

    const analisis = generarAnalisis(statsTiempo.promedio)

    const card = document.createElement('div')
    card.className = 'card'

    card.innerHTML = `
      <h2>${fase}</h2>
      <img src="${datos.imagen}" alt="${fase}">

      <h3>📊 Confidencia (%)</h3>
      <p><b>Promedio:</b> ${statsConfianza.promedio} %</p>
      <p><b>Desviación media:</b> ${statsConfianza.desviacionMedia} %</p>
      <p><b>Desviación estándar:</b> ${statsConfianza.desviacion} %</p>
      <p><b>Varianza:</b> ${statsConfianza.varianza}</p>

      <h3>⏱️ Tiempo (ms)</h3>
      <p><b>Promedio:</b> ${statsTiempo.promedio} ms</p>
      <p><b>Desviación media:</b> ${statsTiempo.desviacionMedia} ms</p>
      <p><b>Desviación estándar:</b> ${statsTiempo.desviacion} ms</p>
      <p><b>Varianza:</b> ${statsTiempo.varianza}</p>

      <p class="analisis">🔍 ${analisis}</p>
    `

    contenedor.appendChild(card)
  })

  // 📌 CONCLUSIÓN
  const conclusion = document.createElement('div')
  conclusion.className = 'conclusion'

  conclusion.innerHTML = `
    <h2>📌 Conclusión del Sistema</h2>
    <p>
      El sistema presenta alta precisión en la detección de fases lunares,
      con valores elevados de confianza. El tiempo de respuesta es eficiente
      tras la inicialización, aunque existe variabilidad en algunas fases,
      lo que sugiere oportunidades de mejora en el modelo.
    </p>
  `

  contenedor.appendChild(conclusion)
}

// 🚀 INICIAR
cargarDatos()