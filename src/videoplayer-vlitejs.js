import Vlitejs from 'https://cdn.jsdelivr.net/npm/vlitejs@8'
import VlitejsVolumeBar from 'https://cdn.jsdelivr.net/npm/vlitejs@8/dist/plugins/volume-bar.js'
import VlitejsHotkeys from 'https://cdn.jsdelivr.net/npm/vlitejs@8/dist/plugins/hotkeys.js'
import { audio_error_handler } from './audio-error-handler.js'

const css3 = document.createElement("link")
css3.rel = "stylesheet"
css3.href = "https://cdn.jsdelivr.net/npm/vlitejs@8/dist/vlite.css"
css3.crossOrigin = true
document.head.appendChild(css3)

Vlitejs.registerPlugin("volume-bar", VlitejsVolumeBar)
Vlitejs.registerPlugin('hotkeys', VlitejsHotkeys, {
	seekStep: 5,
	volumeStep: 0.2
})

const volume_bar_css = document.createElement("link")
volume_bar_css.rel = "stylesheet"
volume_bar_css.crossOrigin = true
volume_bar_css.href = 'https://cdn.jsdelivr.net/npm/vlitejs@8/dist/plugins/volume-bar.css'

document.head.appendChild(volume_bar_css)

const create_vlitejs_controls = function(player_raw, config) {
  let resolve_ready
  const ready = new Promise(resolve => { resolve_ready = resolve })

  new Vlitejs(player_raw, {
    ...config,
    onReady: player => {
      // vLitejs does not sync its UI/state from native play and pause events.
      player_raw.addEventListener("play", () => {
        if (player.isPaused !== false) { player.play() }
      })
      player_raw.addEventListener("pause", () => {
        if (player.isPaused === false) { player.pause() }
      })
      // Changing the native src does not refresh vLitejs's duration display.
      player_raw.addEventListener("durationchange", () => {
        if (Number.isFinite(player_raw.duration)) { player.controlBar.onReady() }
      })
      resolve_ready()
    }
  })

  const play = async () => {
    await ready
    // Keep the native Promise so a rejected play does not mark the UI as playing.
    return player_raw.play()
  }

  return {
    letsPlay: play,
    handlePlay: play,
    handlePause: async () => {
      await ready
      player_raw.pause()
    }
  }
}

const create_videoelem_vlitejs = function(src, tags=null) {
  const player_raw = document.createElement("video")
  const dummy = document.createElement("div")
  dummy.appendChild(player_raw)

  const controls = create_vlitejs_controls(player_raw, {
    options: {
      volume: true,
      autoHide: true,
    },
    plugins: ["volume-bar", "hotkeys"]
  })
  player_raw.src = src
  player_raw.preload = "auto"
  
  const fec = dummy.firstElementChild
  fec.classList.add("video_player_box")
  Object.assign(fec, controls)
  fec.updateSrc = (src, tags) => { player_raw.src = src }
  fec.id = "MediaPlayer"

  fec.call_ended = callback => {
    player_raw.addEventListener("ended", callback)
  }

  return fec
}

const create_audioelem_vlitejs = function(src, tags=null) {
  const player_raw = document.createElement("audio")
  player_raw.addEventListener("error", audio_error_handler)
  const dummy = document.createElement("div")
  dummy.appendChild(player_raw)

  const controls = create_vlitejs_controls(player_raw, {
    options: {
      volume: true,
      autoHide: false,
    },
    plugins: ["volume-bar"]
  })
  player_raw.src = src
  player_raw.preload = "auto"
  
  const fec = dummy.firstElementChild
  Object.assign(fec, controls)
  fec.updateSrc = (src, tags) => { player_raw.src = src }
  fec.id = "MediaPlayer"
  fec.classList.add("vlitejs-audio-box")

  fec.call_ended = callback => {
    player_raw.addEventListener("ended", callback)
  }

  return fec
}

export {create_videoelem_vlitejs, create_audioelem_vlitejs}
