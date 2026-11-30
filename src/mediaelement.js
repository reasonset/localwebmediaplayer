import { audio_error_handler } from "./audio-error-handler.js"

const mediaElement = {
  createVideoElement: function(src, tags=null) {
    const media_div = document.createElement("video")
    media_div.id = "MediaPlayer"
    media_div.classList.add("video_player_box")
    media_div.src = src
    media_div.controls = true
    media_div.preload = "auto"
    media_div.autoplay = true
    media_div.letsPlay = media_div.play
    media_div.handlePlay = media_div.play
    media_div.handlePause = media_div.pause
    media_div.updateSrc = (src, tags) => { media_div.src = src }
    media_div.call_ended = callback => {
      media_div.addEventListener("ended", callback)
    }
    return media_div
  },

  createAudioElement: function(src, tags=null) {
    const media_div = document.createElement("audio")
    media_div.id = "MediaPlayer"
    media_div.src = src
    media_div.controls = true
    media_div.preload = "auto"
    media_div.autoplay = true
    media_div.letsPlay = media_div.play
    media_div.handlePlay = media_div.play
    media_div.handlePause = media_div.pause
    media_div.updateSrc = (src, tags) => { media_div.src = src }
    media_div.addEventListener("error", audio_error_handler)
    media_div.call_ended = callback => {
      media_div.addEventListener("ended", callback)
    }
    return media_div
  }
}

export {mediaElement}