import { http } from '/httpclient.mjs'
import { audio_error_handler } from './audio-error-handler.js'
import { msg_show } from './msgwindow.js'
import { currentState } from './current_state.js'
import { mediaElement } from './mediaelement.js'
import { LocalSettings } from './settings.js'
import { fileFilter } from './filter.js'
import { fileBrowser } from './browser.js'
import { bookreader } from './bookreader.js'
import { mediaURI } from './utils.js'

const toggle_fullscreen = function(elem) {
  if (document.fullscreenElement) {
    document.exitFullscreen()
  } else {
    elem.requestFullscreen().catch((err) => {
      console.error(`Error enabling fullscreen: ${err.message}`);
    })
  }
}

const exit_fullscreen = function() {
  if (document.fullscreenElement) { document.exitFullscreen() }
}

const get_type_from_ext = function(path) {
  const ext = path.replace(/.*\./, "")
  if (["mp4", "mkv", "mov", "webm", "ogv"].includes(ext)) {
    return "video"
  } else if (["mp3", "ogg", "oga", "opus", "m4a", "aac", "flac", "wav"].includes(ext)) {
    return "music"
  } else {
    return "unknown"
  }
}

const update_trackcontrol = function() {
  navigator.mediaSession?.setActionHandler('nexttrack', (currentState.playlist[currentState.playlist_index + 1]) ? (e => {
    playlist_next()
  }) : null)

  navigator.mediaSession?.setActionHandler('previoustrack', (currentState.playlist_index > 0) ? (e => {
    playlist_prev()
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

const set_playlist = async function(type, pathes) {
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
          load_player(currentState.playlist[i], {keep_cover: true})
        } else {
          // skip playlist
          return
        }
      } else {
        load_player(currentState.playlist[i], {keep_cover: true})
      }
    })
  }

  const playlist_div = document.getElementById("PlayList")
  playlist_div.replaceWith(ple)
}

const load_player = function(playlist_item, options={}) {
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
        load_player(currentState.playlist[currentState.playlist_index + 1], {cover: options.cover})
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
}

const file_click = async function(target, type) {
  if (type === "list") {
    await set_playlist(null, target.playlist)
    load_player(currentState.playlist[0])
    switch_player_with_state()
  } else {
    single_play(target.dataset.filePath, type)
  }
}

const single_play = async function(path, type) {
  if (type === "image") {
    show_imgview_with_state(path)
  } else if (type === "plain") {
    show_textview_with_state(path)
  } else if (type === "external-link") {
    open(mediaURI(path))
  } else if (type === "music" || type === "video") {
    await set_playlist(type, [path])
    load_player(currentState.playlist[0])
    switch_player_with_state()
  }
}

const play_all_videos = async function() {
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
  await set_playlist("video", list)
  load_player(currentState.playlist[0])
  switch_player_with_state()
}

const play_all_audio = async function() {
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
  await set_playlist("music", list)
  load_player(currentState.playlist[0], {cover: currentState.cover})
  switch_player_with_state()
}

const playlist_prev = function(e) {
  if (currentState.playlist_index > 0) {
    load_player(currentState.playlist[currentState.playlist_index - 1], {keep_cover: true})
  }
}

const playlist_next = function(e) {
  if (currentState.playlist_index < currentState.playlist.length) {
    load_player(currentState.playlist[currentState.playlist_index + 1], {keep_cover: true})
  }
}

const switch_player = function() {
  const browser = document.getElementById("Browser")
  const player = document.getElementById("Player")
  browser.style.display = "none"
  player.style.display = "block"
  currentState.currentView = "player"
  hide_progress()
}

const switch_player_with_state = function() {
  switch_player()
  history.pushState({
    lwmp: true,
    type: "player"
  }, "")
}

const switch_browser = function() {
  const browser = document.getElementById("Browser")
  const player = document.getElementById("Player")
  browser.style.display = "block"
  player.style.display = "none"
}


const show_textview = async function(path) {
  const box = document.getElementById("TextViewerBox")
  const area = document.getElementById("TextViewer")
  box.style.height = window.innerHeight + "px"
  box.style.width = window.innerWidth + "px"
  const body = await http.get(mediaURI(path), {disable_parse_json: true})
  area.value = body
  box.style.display = "grid"
  currentState.currentView = "textview"
}

const show_textview_with_state = function(path) {
  show_textview(path)
  history.pushState({
    lwmp: true,
    type: "textview",
    path
  }, "")
}

const hide_textview = function(e) {
  const box = document.getElementById("TextViewerBox")
  box.style.display = "none"
}

const show_imgview = function(path) {
  const box = document.getElementById("ImgViewerFigure")
  const container = document.getElementById("ImgViewer")
  const img = document.createElement("img")
  img.src = mediaURI(path)
  img.dataset.path = path
  box.firstChild.replaceWith(img)
  container.style.display = "block"
  currentState.currentView = "imgview"
}

const show_imgview_with_state = function(path) {
  show_imgview(path)
  history.pushState({
    lwmp: true,
    type: "imgview",
    path
  }, "")
}

const switch_imgview = function(path) {
  const img = document.getElementById("ImgViewerFigure").firstChild
  img.src = mediaURI(path)
  img.dataset.path = path
}

const hide_imgview = function(e) {
  const container = document.getElementById("ImgViewer")
  container.style.display = "none"
}

const hide_imgview_callback = function(e) {
  const img = document.getElementById("ImgViewerFigure").firstChild
  const rect = img.getBoundingClientRect()
  const x = e.clientX - rect.left
  const y = e.clientY - rect.top
  const zone_width = rect.width / 3
  const zone_height = rect.height / 5

  if (x < zone_width) {
    const index = currentState.imglist.indexOf(img.dataset.path)
    if (index > 0) {
      switch_imgview(currentState.imglist[index - 1])
    }
  } else if (x < zone_width * 2) {
    if (y < zone_height) {
      toggle_fullscreen(document.getElementById("ImgViewer"))
    } else {
      history.back()
    }
  } else {
    const index = currentState.imglist.indexOf(img.dataset.path)
    if (index < currentState.imglist.length - 1) {
      switch_imgview(currentState.imglist[index + 1])
    }
  }
  e.stopPropagation()
}

const show_progress = function() {
  const pb = document.getElementById("ProgressWrapper")
  pb.style.height = window.innerHeight + "px"
  pb.style.width = window.innerWidth + "px"
  pb.style.display = "block"
  pb.offsetHeight
}

const hide_progress = function() {
  const pb = document.getElementById("ProgressWrapper")
  pb.style.display = "none"
}

/**
 * Load initial location.
 */
const app_initialize = async () => {
  LocalSettings.load()
  let initial_path = window.location.search.replace(/^\?/, "") || ""
  initial_path = decodeURIComponent(initial_path)
  history.replaceState({
    lwmp: true,
    type: "browser",
    path: initial_path
  }, "")
  fileBrowser.load_browser_with_state(initial_path)
}

// Setup navigation button events

document.getElementById("ShowPlayer").addEventListener("click", e => { switch_player_with_state() })
document.getElementById("BackToBrowser").addEventListener("click", e => { history.back() })
document.getElementById("PlayAllVideos").addEventListener("click", e => { play_all_videos() })
document.getElementById("PlayAllAudio").addEventListener("click", e => { play_all_audio() })

document.getElementById("PlaylistNext").addEventListener("click", playlist_next)
document.getElementById("PlaylistPrev").addEventListener("click", playlist_prev)

document.getElementById("TextViewerCloseBtn").addEventListener("click", e => { history.back() })

document.getElementById("BookReader").addEventListener("click", e => {bookreader.show_with_state(e)})

document.getElementById("ImgViewer").addEventListener("click", hide_imgview_callback)
document.getElementById("BookReaderBox").addEventListener("click", e => {bookreader.touch_callback(e)})
document.getElementById("BookReaderBox").addEventListener("click", e => { e.stopPropagation() })
document.getElementById("BookReaderOptionModalBox").addEventListener("click", e => {bookreader.hide_options(e)})
document.getElementById("BookReaderOptionModal").addEventListener("click", e => { e.stopPropagation() })
document.getElementById("BookReaderOptionSpread").addEventListener("click", e => {bookreader.opt_spread(e)})
document.getElementById("BookReaderOptionOrder").addEventListener("click", e => {bookreader.opt_rtl(e)})
document.getElementById("BookReaderOptionFullscreen").addEventListener("click", e => {e.stopPropagation(); e.preventDefault(); toggle_fullscreen(document.getElementById("BookReaderBox"))})
document.getElementById("BookReaderPageJump").addEventListener("click", e => {bookreader.opt_jump(e)})

const upelem = document.getElementById("UpParent")
upelem.addEventListener("click", e => {
  const pathview = document.getElementById("CurrentPath")
  if (!pathview.value) { return }
  const path = pathview.value.replace(/\/[^/]*$/, "")
  fileBrowser.load_browser_with_state(path.includes("/") ? path : "")
})

//

// Setup resize event
window.addEventListener("resize", e => {
  const vpx = Math.max(document.documentElement.clientWidth || 0, window.innerWidth || 0)
  if (vpx != currentState.viewportX) {
    currentState.scroll_position = {}
    currentState.viewportX = vpx
  }

  const pw = document.getElementById("ProgressWrapper")
  pw.style.height = window.innerHeight + "px"
  pw.style.width = window.innerWidth + "px"

  if (currentState.bookreader.shown) {
    bookreader.hide({discard_cache: false})

    setTimeout(() => {
      bookreader.show({at: currentState.bookreader.page})
    }, 300)
  }
})

// Setup keyboard event
document.getElementById("BookReaderBox").addEventListener("keydown", e => {
  if (e.code === "ArrowDown") {
    bookreader.next2()
    e.preventDefault()
  } else if (e.code === "ArrowUp") {
    bookreader.prev2()
    e.preventDefault()
  } else if (e.code === "ArrowLeft") {
    currentState.bookreader.rtl ? bookreader.next2() : bookreader.prev2()
    e.preventDefault()
  } else if (e.code === "ArrowRight") {
    currentState.bookreader.rtl ? bookreader.prev2() : bookreader.next2()
    e.preventDefault()
  } else if (e.code === "PageDown") {
    bookreader.next1()
    e.preventDefault()
  } else if (e.code === "PageUp") {
    bookreader.prev1()
    e.preventDefault()
  } else if (e.code === "Home") {
    const pagenum = document.getElementById("BookReaderPageNumber")
    pagenum.value = 1
    bookreader.opt_jump(e)
  } else if (e.code === "End") {
    const pagenum = document.getElementById("BookReaderPageNumber")
    pagenum.value = currentState.imglist.length // Adjust last page in draw.
    bookreader.opt_jump(e)
  } else if (e.key === "s" || e.key === "d") {
    bookreader.opt_spread(e)
  } else if (e.key === "r" || e.key === "m") {
    bookreader.opt_rtl(e)
  } else if (e.code === "Escape") {
    history.back()
    e.preventDefault()
  }
})

document.getElementById("BookReaderBox").addEventListener("wheel", ev => {
  if (ev.deltaY > 0) {
    bookreader.next2()
  } else if (ev.deltaY < 0) {
    bookreader.prev2()
  }
  ev.preventDefault()
})

document.getElementById("BookReaderOptionModal").addEventListener("wheel", ev => {
  ev.stopPropagation()
})

document.getElementById("BookReaderOptionPreloadPageSubmit").addEventListener("click", async ev => {
  const options = document.getElementById("BookReaderOptionPreloadPage")
  const value = options.value.split(":")
  currentState.bookreader.preload_strategy.fetch = value[0]
  currentState.bookreader.preload_strategy.cache = value[1] || null
  ev.preventDefault()
  ev.stopPropagation()

  if (value[0] == "greedy") {
    await bookreader.prefetch_cache_greedy()
  }
})

// Back navigation
window.addEventListener("popstate", e => {
  const state = e.state
  if (!state.lwmp) { return }
  if (currentState.currentView) {
    switch (currentState.currentView) {
      case "player":
        switch_browser()
        break
      case "textview":
        hide_textview()
        break
      case "imgview":
        hide_imgview()
        exit_fullscreen()
        break
      case "book":
        bookreader.hide()
        exit_fullscreen()
        break
    }
    currentState.currentView = null
  } else {
    switch (state.type) {
      case "player":
        switch_player()
        break
      case "textview":
        show_textview(state.path)
        break
      case "imgview":
        show_imgview(state.path)
        break
      case "book":
        bookreader.show()
        break
      default:
        fileBrowser.load_browser(state.path)
    }
  }
})

app_initialize()
