import { mediaURI } from './utils.js'
import { currentState } from './current_state.js'

const imgView = {
  show_imgview: function(path) {
    const box = document.getElementById("ImgViewerFigure")
    const container = document.getElementById("ImgViewer")
    const img = document.createElement("img")
    img.src = mediaURI(path)
    img.dataset.path = path
    box.firstChild.replaceWith(img)
    container.style.display = "block"
    currentState.currentView = "imgview"
  },

  show_imgview_with_state: function(path) {
    imgView.show_imgview(path)
    history.pushState({
      lwmp: true,
      type: "imgview",
      path
    }, "")
  },

  switch_imgview: function(path) {
    const img = document.getElementById("ImgViewerFigure").firstChild
    img.src = mediaURI(path)
    img.dataset.path = path
  },

  hide_imgview: function(e) {
    const container = document.getElementById("ImgViewer")
    container.style.display = "none"
  },

  hide_imgview_callback: function(e) {
    const img = document.getElementById("ImgViewerFigure").firstChild
    const rect = img.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    const zone_width = rect.width / 3
    const zone_height = rect.height / 5

    if (x < zone_width) {
      const index = currentState.imglist.indexOf(img.dataset.path)
      if (index > 0) {
        imgView.switch_imgview(currentState.imglist[index - 1])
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
        imgView.switch_imgview(currentState.imglist[index + 1])
      }
    }
    e.stopPropagation()
  }
}

export {imgView}
