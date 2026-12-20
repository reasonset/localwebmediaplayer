import { currentState } from "./current_state.js"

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

const mediaURI = function (path) {
  const origin = "/media/" + path.split("/").map(encodeURIComponent).join("/")
  if (currentState.transcode[origin]) {
    return currentState.transcode[origin]
  } else {
    return origin
  }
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

export {
  mediaURI,
  get_type_from_ext,
  show_progress,
  hide_progress,
}
