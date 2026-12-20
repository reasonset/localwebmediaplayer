import { currentState } from "./current_state.js"
import { http } from '/httpclient.mjs'
import { mediaURI } from './utils.js'

const textView = {
  show_textview: async function(path) {
    const box = document.getElementById("TextViewerBox")
    const area = document.getElementById("TextViewer")
    box.style.height = window.innerHeight + "px"
    box.style.width = window.innerWidth + "px"
    const body = await http.get(mediaURI(path), {disable_parse_json: true})
    area.value = body
    box.style.display = "grid"
    currentState.currentView = "textview"
  },

  show_textview_with_state: function(path) {
    textView.show_textview(path)
    history.pushState({
      lwmp: true,
      type: "textview",
      path
    }, "")
  },

  hide_textview: function(e) {
    const box = document.getElementById("TextViewerBox")
    box.style.display = "none"
  }
}

export {textView}
