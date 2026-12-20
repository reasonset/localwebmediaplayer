import { currentState } from './current_state.js'
import { LocalSettings } from './settings.js'
import { fileFilter } from './filter.js'
import { fileBrowser } from './browser.js'
import { bookreader } from './bookreader.js'
import { imgView } from './imgview.js'
import { textView } from './textview.js'
import { mediaPlayer } from './mediaplayer.js'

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

const switch_browser = function() {
  const browser = document.getElementById("Browser")
  const player = document.getElementById("Player")
  browser.style.display = "block"
  player.style.display = "none"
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

document.getElementById("ShowPlayer").addEventListener("click", e => { mediaPlayer.switch_player_with_state() })
document.getElementById("BackToBrowser").addEventListener("click", e => { history.back() })
document.getElementById("PlayAllVideos").addEventListener("click", e => { mediaPlayer.play_all_videos() })
document.getElementById("PlayAllAudio").addEventListener("click", e => { mediaPlayer.play_all_audio() })

document.getElementById("PlaylistNext").addEventListener("click", mediaPlayer.playlist_next)
document.getElementById("PlaylistPrev").addEventListener("click", mediaPlayer.playlist_prev)

document.getElementById("TextViewerCloseBtn").addEventListener("click", e => { history.back() })

document.getElementById("BookReader").addEventListener("click", e => {bookreader.show_with_state(e)})

document.getElementById("ImgViewer").addEventListener("click", imgView.hide_imgview_callback)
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
        textView.hide_textview()
        break
      case "imgview":
        imgView.hide_imgview()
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
        mediaPlayer.switch_player()
        break
      case "textview":
        textView.show_textview(state.path)
        break
      case "imgview":
        imgView.show_imgview(state.path)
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
