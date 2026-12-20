import { currentState } from "./current_state.js"

const mediaURI = function (path) {
  const origin = "/media/" + path.split("/").map(encodeURIComponent).join("/")
  if (currentState.transcode[origin]) {
    return currentState.transcode[origin]
  } else {
    return origin
  }
}

export {
  mediaURI
}