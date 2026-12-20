import { currentState } from './current_state.js'
import { fileBrowser } from './browser.js'

const filterElement = document.getElementById("OpenFilter")

filterElement.addEventListener("click", ev => {
  console.log(currentState.filelist)
  const str = prompt("Filter")
  fileBrowser.load_browser(null, {alt: {
    ...currentState.filelist,
    directory: currentState.filelist.directory.filter(i => {
      let matched = true
      if (!i.path.replace(/.*\//, "").includes(str)) { matched = false }
      return matched
    }),
    file: currentState.filelist.file.filter(i => {
      let matched = true
      if (!i.path.replace(/.*\//, "").includes(str)) { matched = false }
      return matched
    })
  }})
})

const fileFilter = {}
export {fileFilter}