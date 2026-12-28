import { currentState } from "./current_state.js"
import { mediaElement } from './mediaelement.js'
import { msg_show } from './msgwindow.js'
import { http } from '/httpclient.mjs'
import { 
  mediaURI,
  show_progress,
  hide_progress,
  get_type_from_ext
} from './utils.js'

const update_trackcontrol = function() {
  navigator.mediaSession?.setActionHandler('nexttrack', (currentState.playlist[currentState.playlist_index + 1]) ? (e => {
    mediaPlayer.playlist_next()
  }) : null)

  navigator.mediaSession?.setActionHandler('previoustrack', (currentState.playlist_index > 0) ? (e => {
    mediaPlayer.playlist_prev()
  }) : null)
}

const enblae_playcontrol = function() {
  navigator.mediaSession?.setActionHandler('play', e => {
    const media_div = document.getElementById("MediaPlayer")
    media_div.handlePlay()
  })

  navigator.mediaSession?.setActionHandler('pause', e => {
    const media_div = document.getElementById("MediaPlayer")
    media_div.handlePause()
  })
}

const disable_playcontrol = function() {
  navigator.mediaSession?.setActionHandler('play', null)
  navigator.mediaSession?.setActionHandler('pause', null)
  navigator.mediaSession?.setActionHandler('nexttrack', null)
  navigator.mediaSession?.setActionHandler('previoustrack', null)
}

const mediaPlayer = {
  set_playlist: async function(type, pathes) {
    currentState.playlist = []
    const ple = document.createElement("div")
    ple.id = "PlayList"
    if (currentState.systemInfo.use_metadata) {
      const missing_metadata = []
      for (let i=0; i < pathes.length; i++) {
        if (!currentState.metadata[pathes[i]]) {
          missing_metadata.push(pathes[i])
        }
      }
      if (missing_metadata.length > 0) {
        show_progress()
        const meta_result = await http.post("/metadata.rb", missing_metadata)
        for (const k in meta_result) {
          currentState.metadata[k] = meta_result[k]
        }
      }
    }
    for (let i=0; i < pathes.length; i++) {
      let acttype = type || get_type_from_ext(pathes[i].replace(/.*\./, ""))
      currentState.playlist.push({
        path: pathes[i],
        index: i,
        type: acttype,
        metadata: currentState.metadata[pathes[i]]
      })
      const li = document.createElement("div")
      li.dataset.filePath = pathes[i]
      li.dataset.index = i
      const lit = document.createTextNode(
        currentState.metadata[pathes[i]]?.tags?.title ? (currentState.metadata[pathes[i]].tags.title + (currentState.metadata[pathes[i]]?.tags?.artist ? ` - ${currentState.metadata[pathes[i]].tags.artist}` : "")) : pathes[i].replace(/.*\//, "")
      )
      li.appendChild(lit)
      ple.appendChild(li)
  
      li.addEventListener("click", e => {
        if (!type) {
          if (acttype === "video" || acttype === "music") {
            mediaPlayer.load_player(currentState.playlist[i], {keep_cover: true})
          } else {
            // skip playlist
            return
          }
        } else {
          mediaPlayer.load_player(currentState.playlist[i], {keep_cover: true})
        }
      })
    }
  
    const playlist_div = document.getElementById("PlayList")
    playlist_div.replaceWith(ple)
  },
  
  load_player: function(playlist_item, options={}) {
    const type = playlist_item.type
    let cover_url
    if (type === "unknown" ) {return}
    let media_div
    const sametype = currentState.mediatype == type
    if (sametype) {
      media_div = document.getElementById("MediaPlayer")
    } else {
      if (type === "music") {
        media_div = mediaElement.createAudioElement(mediaURI(playlist_item.path), currentState.metadata[playlist_item.path]?.tags)
        // media_div.autoplay = "autoplay"
      } else if (type === "video") {
        media_div = mediaElement.createVideoElement(mediaURI(playlist_item.path), currentState.metadata[playlist_item.path]?.tags)
        // media_div.autoplay = "autoplay"
      }
    }
    currentState.playlist_index = playlist_item.index
    currentState.mediatype = type
  
    // Set cover
    cover_url = currentState.metadata[playlist_item.path]?.tags?.artwork?.[0]?.src || (options.cover && mediaURI(options.cover))
    if (cover_url) {
      const imgdiv = document.createElement("div")
      imgdiv.id = "CoverImage"
      const coverimg = document.createElement("img")
      coverimg.src = cover_url
      imgdiv.appendChild(coverimg)
      document.getElementById("CoverImage").replaceWith(imgdiv)
      // document.getElementById("CoverImage").appendChild(imgdiv)
    } else {
      const imgdiv = document.createElement("div")
      imgdiv.id = "CoverImage"
      document.getElementById("CoverImage").replaceWith(imgdiv)
    }
  
    const listitems = document.getElementById("PlayList").getElementsByTagName("div")
    for (let i=0; i < listitems.length; i++) {
      if (i === playlist_item.index) {
        listitems[i].className = "current_playitem"
      } else {
        listitems[i].className = "noncurrent_playitem"
      }
    }
  
    if (sametype) {
      media_div.updateSrc(mediaURI(playlist_item.path), (currentState.metadata[playlist_item.path]?.tags || {}))
    } else {
      const player_div = document.getElementById("MediaPlayer")
      media_div.call_ended(e => {
        if (currentState.playlist_index + 1 < currentState.playlist.length) {
          mediaPlayer.load_player(currentState.playlist[currentState.playlist_index + 1], {cover: options.cover})
        } else {
          disable_playcontrol()
          msg_show("Playback complete.")
        }
      })
      player_div.replaceWith(media_div)
    }
  
    media_div.letsPlay().then(() => {
      if (currentState.metadata[playlist_item.path]) {
        navigator.mediaSession.metadata = new MediaMetadata(currentState.metadata[playlist_item.path].tags || {})
      }
    })
  
    // Handle mediaSession.setActionHandler()
    update_trackcontrol()
    if (!currentState.player_exist) {
      enblae_playcontrol()
      currentState.player_exist = true
    }
  },
  
  play_all_videos: async function() {
    const list = []
    for (const i of currentState.filelist.file) {
      if (i.type === "video") {
        list.push(i.path)
      }
    }
    if (list.length < 1) {
      msg_show("No video on this directory.")
      return
    }
    await mediaPlayer.set_playlist("video", list)
    mediaPlayer.load_player(currentState.playlist[0])
    mediaPlayer.switch_player_with_state()
  },
  
  play_all_audio: async function() {
    const list = []
    for (const i of currentState.filelist.file) {
      if (i.type === "music") {
        list.push(i.path)
      }
    }
    if (list.length < 1) {
      msg_show("No audio on this directory.")
      return
    }
    await mediaPlayer.set_playlist("music", list)
    mediaPlayer.load_player(currentState.playlist[0], {cover: currentState.cover})
    mediaPlayer.switch_player_with_state()
  },
  
  playlist_prev: function(e) {
    if (currentState.playlist_index > 0) {
      mediaPlayer.load_player(currentState.playlist[currentState.playlist_index - 1], {keep_cover: true})
    }
  },
  
  playlist_next: function(e) {
    if (currentState.playlist_index < currentState.playlist.length) {
      mediaPlayer.load_player(currentState.playlist[currentState.playlist_index + 1], {keep_cover: true})
    }
  },
  
  switch_player: function() {
    const browser = document.getElementById("Browser")
    const player = document.getElementById("Player")
    browser.style.display = "none"
    player.style.display = "block"
    currentState.currentView = "player"
    hide_progress()
  },
  
  switch_player_with_state: function() {
    mediaPlayer.switch_player()
    history.pushState({
      lwmp: true,
      type: "player"
    }, "")
  }
}

export {mediaPlayer}
