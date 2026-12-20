import { currentState } from './current_state.js'
import { mediaElement } from './mediaelement.js'
import { msg_show } from './msgwindow.js'

const Opts = {
  video_player: document.getElementById("SettingsOptVideoPlayer"),
  audio_player: document.getElementById("SettingsOptAudioPlayer"),
}

const LocalSettings = {
  load: function() {
    const settings_str = localStorage.getItem("settings")
    if (settings_str) {
      const settings = JSON.parse(settings_str)
      currentState.LocalSettings = settings
      Object.keys(settings).forEach(k => {
        Opts[k].value = settings[k]
      })
      
      // Video Player setup
      switch (settings.video_player) {
        case "vidstack":
          import("/videoplayer-vidstack.js").then(mod => {
            mediaElement.createVideoElement = mod.create_videoelem_vidstack
          })
          break
        case "vlitejs":
          import("/videoplayer-vlitejs.js").then(mod => {
            mediaElement.createVideoElement = mod.create_videoelem_vlitejs
          })
          break
        case "plyr":
          import("/videoplayer-plyr.js").then(mod => {
            mediaElement.createVideoElement = mod.create_videoelem_plyr
          })
          break
        case "fluid":
          import("/videoplayer-fluid.js").then(mod => {
            mediaElement.createVideoElement = mod.create_videoelem_fluid
          })
          break
        case 'videojs':
          import("/videoplayer-videojs.js").then(mod => {
            mediaElement.createVideoElement = mod.create_videoelem_videojs
          })
          break
        default:
          void 0
      }
  
      // Audio Player setup
      switch (settings.audio_player) {
        case "vidstack":
          import("/videoplayer-vidstack.js").then(mod => {
            mediaElement.createAudioElement = mod.create_audioelem_vidstack
          })
          break
        case "vlitejs":
          import("/videoplayer-vlitejs.js").then(mod => {
            mediaElement.createAudioElement = mod.create_audioelem_vlitejs
          })
          break
        case "plyr":
          import("/videoplayer-plyr.js").then(mod => {
            mediaElement.createAudioElement = mod.create_audioelem_plyr
          })
          break
        case "videojs":
          import("/videoplayer-videojs.js").then(mod => {
            mediaElement.createAudioElement = mod.create_audioelem_videojs
          })
          break
        default:
          void 0
      }
    }
  },

  save: function() {
    const settings = {}
    Object.keys(Opts).forEach(k => {
      settings[k] = Opts[k].value
    })

    try {
      localStorage.setItem("settings", JSON.stringify(settings))
      msg_show("Saved.")
    } catch(e) {
      msg_show("Failed to save settings.", "err")
    }
  }
}

document.getElementById("OpenSettings").addEventListener("click", e => {
  document.getElementById("SettingsBox").style.display = "block"
  e.stopPropagation()
})

document.getElementById("SettingsCloseBtn").addEventListener("click", e => {
  document.getElementById("SettingsBox").style.display = "none"
  e.stopPropagation()
})

document.getElementById("SettingsSaveBtn").addEventListener("click", e => {
  LocalSettings.save()
  e.preventDefault()
  e.stopPropagation()
})

export {LocalSettings}
