import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm'
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '../config/supabase-config.js'

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
const MODEL_URL = 'https://teachablemachine.withgoogle.com/models/TFYD0l-u1/'

let model = null

const emojis = {
  'LUNA NUEVA':       '🌑',
  'LUNA LLENA':       '🌕',
  'CUARTO CRECIENTE': '🌓',
  'CUARTO MENGUANTE': '🌗',
  'NINGUNO':          '❌'
}

document.addEventListener("DOMContentLoaded", () => {

  const video = document.getElementById('webcam')
  const canvas = document.getElementById('canvas')
  const modeloEstado = document.getElementById('modeloEstado')
  const btnDetectar = document.getElementById('btnDetectar')
  const btnConfidencia = document.getElementById('btnConfidencia')

  // 🔘 BOTÓN CONFIDENCIA
 if (btnConfidencia) {
  btnConfidencia.addEventListener("click", () => {
    alert("SI FUNCIONA EL BOTON")
  })
}

  // 🎥 INICIAR CÁMARA
  async function iniciarCamara() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: 480, height: 340 }
      })
      video.srcObject = stream
    } catch (err) {
      modeloEstado.textContent = '❌ Sin acceso a cámara: ' + err.message
      modeloEstado.style.color = '#ff4c4c'
    }
  }

  // 🤖 CARGAR MODELO
  async function cargarModelo() {
    try {
      modeloEstado.textContent = '⏳ Cargando modelo...'
      const modelURL    = MODEL_URL + 'model.json?t=' + Date.now()
      const metadataURL = MODEL_URL + 'metadata.json?t=' + Date.now()
      model = await tmImage.load(modelURL, metadataURL)
      modeloEstado.textContent = '✅ Modelo listo — puedes capturar'
      modeloEstado.classList.add('listo')
      btnDetectar.disabled = false
    } catch (err) {
      modeloEstado.textContent = '❌ Error cargando modelo: ' + err.message
      modeloEstado.style.color = '#ff4c4c'
    }
  }

  // 📸 CAPTURAR Y DETECTAR
  window.capturarYDetectar = async function() {
    if (!model) return

    btnDetectar.textContent = '⏳ Detectando...'
    btnDetectar.disabled = true

    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    const ctx = canvas.getContext('2d')
    ctx.drawImage(video, 0, 0)

    const imagen_base64 = canvas.toDataURL('image/jpeg', 0.5)
    document.getElementById('previewImg').src = imagen_base64
    document.getElementById('previewArea').style.display = 'block'

    const tiempoInicio = performance.now()
    const predicciones = await model.predict(canvas)
    const tiempo_ms = Math.round(performance.now() - tiempoInicio)

    const mejor = predicciones.reduce((a, b) => a.probability > b.probability ? a : b)
    const fase_detectada = mejor.className.trim()
    const confianza = (mejor.probability * 100).toFixed(1)
    const emoji = emojis[fase_detectada] || '🌙'

    document.getElementById('faseTexto').textContent = `${emoji} ${fase_detectada}`
    document.getElementById('confianzaTexto').textContent = `Confianza: ${confianza}%`
    document.getElementById('tiempoTexto').textContent = `⏱️ Tiempo de detección: ${tiempo_ms} ms`
    document.getElementById('resultado').style.display = 'block'

    const estadoEl = document.getElementById('estadoGuardado')

    if (fase_detectada === 'NINGUNO') {
      estadoEl.textContent = '⚠️ No se detectó fase lunar — no se guardó'
      estadoEl.className = 'estado warning'
    } else {
      try {
        const { error } = await supabase.from('detecciones').insert([{
          fase_detectada,
          confianza: parseFloat(confianza),
          tiempo_ms,
          imagen_base64
        }])
        if (error) throw error
        estadoEl.textContent = '✅ Guardado en base de datos'
        estadoEl.className = 'estado ok'
      } catch (err) {
        estadoEl.textContent = '❌ Error al guardar: ' + err.message
        estadoEl.className = 'estado error'
      }
    }

    btnDetectar.textContent = '📸 Capturar y Detectar'
    btnDetectar.disabled = false
  }

  iniciarCamara()
  cargarModelo()

})