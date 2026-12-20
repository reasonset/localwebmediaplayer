import { http } from '/httpclient.mjs'
import { currentState } from './current_state.js'
import { msg_show } from './msgwindow.js'
import { imgView } from './imgview.js'
import { textView } from './textview.js'
import { mediaPlayer } from './mediaplayer.js'

// Compare numeric elements in file name as number like Nemo
// e.g. ["foo15", "foo100", "foo4"].sort(sortFiles) => foo4, foo15, foo100
const sortfiles_collator = new Intl.Collator(undefined, { numeric: true })
const sortFiles = (a, b) => sortfiles_collator.compare(a.path, b.path)

const thumbURI = function (path) {
  return "/transcode/thumb/" + path.split("/").map(encodeURIComponent).join("/") + ".thumb.webp"
}

// Lazy image load observer
const thumbnailObserver = new IntersectionObserver((entries, observer) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      const img = entry.target
      if (img.dataset.thumbnail) {
        const thumb = img.dataset.thumbnail
        const temp_img = new Image()
        temp_img.onload = () => {
          img.src = thumb
          img.className = "thumbnail"
        }
        temp_img.onerror = () => {
          console.warn('Thumbnail load failed for:', thumb)
        }
        temp_img.src = thumb
      }
      observer.unobserve(img)
    }
  })
}, {})

const setupSystemInfo = function(env) {
  currentState.systemInfo = env
  document.title = env.server_name + " - Local Web Media Player"

  // Get transcode data list
  getTranscodeInfo()
}

const build_imglist = function() {
  currentState.imglist = []
  for (const i of currentState.filelist.file) {
    if (i.type === "image") {
      currentState.imglist.push(i.path)
    }
  }
}

const getTranscodeInfo = async function() {
  try {
    const result = await http.get("/info/transcode_meta.json")
    currentState.transcode = result
  } catch(e) {
    void 0
  }
}

const file_click = async function(target, type) {
  if (type === "list") {
    await mediaPlayer.set_playlist(null, target.playlist)
    mediaPlayer.load_player(currentState.playlist[0])
    mediaPlayer.switch_player_with_state()
  } else {
    single_play(target.dataset.filePath, type)
  }
}

const single_play = async function(path, type) {
  if (type === "image") {
    imgView.show_imgview_with_state(path)
  } else if (type === "plain") {
    textView.show_textview_with_state(path)
  } else if (type === "external-link") {
    open(mediaURI(path))
  } else if (type === "music" || type === "video") {
    await mediaPlayer.set_playlist(type, [path])
    mediaPlayer.load_player(currentState.playlist[0])
    mediaPlayer.switch_player_with_state()
  }
}

const fileBrowser = {
  load_browser: async function(path, options={}) {
    let result

    if (!options.alt) {
      try {
        const query = {path}
        if (!currentState.systemInfo) {
          query.info = "true"
        }
        result = await http.get("/mediaplay.rb", {query})
      } catch(e) {
        msg_show("HTTP Error", "err", e)
        return
      }
      currentState.filelist = {
        ...result,
        directory: result.directory.sort(sortFiles),
        file: result.file.sort(sortFiles)
      }
      build_imglist()
      thumbnailObserver.disconnect()
  
      if (result.environment) {
        setupSystemInfo(result.environment)
      }
    } else {
      result = options.alt
    }

    const filelist_div = document.createElement("div")
    filelist_div.id = "FileList"

    for (const i of result.directory) {
      const fi = document.createElement("div")
      fi.className = "file_item"
      fi.dataset.filePath = i.path
      const fii =  document.createElement("div")
      fii.className = "folder"
      const fiii = document.createElement("img")
      fiii.src = "/img/folder.svg"
      fiii.className = "svgicon"
      const fin = document.createElement("div")
      fin.className = "filename"
      const fint = document.createTextNode(i.path.replace(/.*\//, ""))
      fii.appendChild(fiii)
      fin.appendChild(fint)
      fi.appendChild(fii)
      fi.appendChild(fin)

      fi.addEventListener("click", e => {
        fileBrowser.load_browser_with_state(e.currentTarget.dataset.filePath)
      })

      filelist_div.appendChild(fi)

    }

    for (const i of result.file) {
      const fi = document.createElement("div")
      fi.className = "file_item"
      fi.dataset.filePath = i.path
      fi.playlist = i.list
      fi.dataset.mediaType = i.type
      const fii =  document.createElement("div")
      fii.className = i.type
      const fiii = document.createElement("img")
      fiii.src = `/img/${i.type}.svg`
      if (currentState.systemInfo.use_thumbnail && i.thumbnail && ["video", "music", "image"].includes(i.type)) {
        fiii.dataset.thumbnail = thumbURI(i.path)
        fiii.className = "svgicon lazy-thumb"
      } else {
        fiii.className = "svgicon"
      }
      const fin = document.createElement("div")
      fin.className = "filename"
      const fint = document.createTextNode(i.path.replace(/.*\//, ""))
      fii.appendChild(fiii)
      fin.appendChild(fint)
      fi.appendChild(fii)
      fi.appendChild(fin)

      fi.addEventListener("click", e => {
        file_click(e.currentTarget, i.type)
      })

      filelist_div.appendChild(fi)
    }

    const pathview = document.getElementById("CurrentPath")
    pathview.value = path

    if (currentState.path) {
      const current_position = window.scrollY
      currentState.scroll_position[currentState.path] = current_position
    }

    const l = document.getElementById("FileList")
    l.replaceWith(filelist_div)

    filelist_div.querySelectorAll('.lazy-thumb').forEach(el => {
      thumbnailObserver.observe(el)
    })

    if (currentState.scroll_position[path] != null) {
      window.scrollTo({top: currentState.scroll_position[path]})
    }

    currentState.path = path

    currentState.cover = result.cover
  },
  
  load_browser_with_state: function(path) {
    history.pushState({
      lwmp: true,
      type: "browser",
      path
    }, "")
    fileBrowser.load_browser(path)
  }
}

export {fileBrowser}
