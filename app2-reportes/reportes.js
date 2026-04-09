import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm'
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '../config/supabase-config.js'

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)

const emojis = {
  'LUNA NUEVA':       '🌑',
  'LUNA LLENA':       '🌕',
  'CUARTO CRECIENTE': '🌓',
  'CUARTO MENGUANTE': '🌗'
}

const badges = {
  'LUNA NUEVA':       'badge-nueva',
  'LUNA LLENA':       'badge-llena',
  'CUARTO CRECIENTE': 'badge-creciente',
  'CUARTO MENGUANTE': 'badge-menguante'
}

function promedio(arr) {
  return arr.reduce((a, b) => a + b, 0) / arr.length
}

function mediana(arr) {
  const sorted = [...arr].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid]
}

function desviacionEstandar(arr) {
  const avg = promedio(arr)
  const v = arr.reduce((sum, x) => sum + Math.pow(x - avg, 2), 0) / arr.length
  return Math.sqrt(v)
}

function varianza(arr) {
  const avg = promedio(arr)
  return arr.reduce((sum, x) => sum + Math.pow(x - avg, 2), 0) / arr.length
}

async function cargarReportes() {
  const cargandoEl = document.getElementById('cargando')

  try {
    const { data, error } = await supabase
      .from('detecciones')
      .select('*')
      .order('fecha', { ascending: false })

    if (error) throw error

    if (!data || data.length === 0) {
      cargandoEl.textContent = '⚠️ No hay detecciones guardadas aún.'
      return
    }

    cargandoEl.style.display = 'none'

    // Agrupar por fase
    const grupos = {}
    data.forEach(row => {
      const fase = row.fase_detectada.trim()
      if (!grupos[fase]) grupos[fase] = []
      grupos[fase].push(row.tiempo_ms)
    })

    // Tarjetas estadísticas
    const grid = document.getElementById('cardsGrid')
    grid.innerHTML = ''

    Object.entries(grupos).forEach(([fase, tiempos]) => {
      const avg  = promedio(tiempos).toFixed(1)
      const med  = mediana(tiempos).toFixed(1)
      const std  = desviacionEstandar(tiempos).toFixed(1)
      const vari = varianza(tiempos).toFixed(1)
      const emoji = emojis[fase] || '🌙'

      grid.innerHTML += `
        <div class="card">
          <div class="card-emoji">${emoji}</div>
          <div class="card-nombre">${fase}</div>
          <div class="stat">⏱️ Tiempo Promedio: <span>${avg} ms</span></div>
          <div class="stat">📊 Tiempo Medio: <span>${med} ms</span></div>
          <div class="stat">📉 Desv. Estándar: <span>${std}</span></div>
          <div class="stat">📐 Varianza: <span>${vari}</span></div>
          <div class="card-total">Total detecciones: ${tiempos.length}</div>
        </div>
      `
    })

   // Tabla TODAS las detecciones
    const tbody = document.getElementById('tablaBody')
    tbody.innerHTML = ''

    // ✅ Mostrar total real
    document.getElementById('tituloTabla').textContent = 
      `📋 Todas las detecciones (${data.length} registros)`

    data.forEach(row => {
      const fase = row.fase_detectada.trim()
      const badge = badges[fase] || ''
      const fecha = new Date(row.fecha).toLocaleString('es-PE')
      const imgTag = row.imagen_base64
        ? `<img src="${row.imagen_base64}" class="thumb">`
        : '—'

      tbody.innerHTML += `
        <tr id="fila-${row.id}">
          <td>${imgTag}</td>
          <td><span class="badge ${badge}">${emojis[fase] || '🌙'} ${fase}</span></td>
          <td>${row.confianza}%</td>
          <td>${row.tiempo_ms} ms</td>
          <td>${fecha}</td>
          <td>
            <button class="btn-eliminar" onclick="eliminarFila(${row.id})">
              🗑️ Eliminar
            </button>
          </td>
        </tr>
      `
    })

    document.getElementById('tablaSection').style.display = 'block'

  } catch (err) {
    cargandoEl.textContent = '❌ Error cargando datos: ' + err.message
  }
}

// ✅ Eliminar fila individual
window.eliminarFila = async function(id) {
  if (!confirm('¿Eliminar esta detección?')) return

  try {
    const { error } = await supabase
      .from('detecciones')
      .delete()
      .eq('id', id)

    if (error) throw error

    document.getElementById('fila-' + id).remove()

  } catch (err) {
    alert('❌ Error al eliminar: ' + err.message)
  }
}

cargarReportes()