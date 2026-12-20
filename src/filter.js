import { currentState } from './current_state.js'
import { fileBrowser } from './browser.js'

const filterElement = document.getElementById("OpenFilter")
const filterBox = document.getElementById("FilterBox")
const filterForm = document.getElementById("FilterForm")

const basic_filter = (cond, i) => {
  let matched = true
  const fn = i.path.replace(/.*\//, "")
  // File name
  if (cond.name && !fn.includes(cond.name)) { matched = false }

  // Extensions (Suffix)
  if (cond.exts && !cond.exts.some(x => fn.slice(-(x.length)) === x )) { matched = false }

  // Prefix
  if (cond.prefix && !cond.prefix.some(x => fn.slice(0, x.length) === x )) { matched = false }

  return matched
}

const fileFilter = {
  filter: (cond) => {
    fileBrowser.load_browser(null, {alt: {
      ...currentState.filelist,
      directory: currentState.filelist.directory.filter(i => {
        let matched = basic_filter(cond, i)

        return matched
      }),
      file: currentState.filelist.file.filter(i => {
        let matched = basic_filter(cond, i)

        return matched
      })
    }})
  }
}

filterElement.addEventListener("click", ev => {
  console.log(currentState.filelist)
  filterBox.style.display = "block"
})

const filter_close = () => {
  document.getElementById("FilterBox").style.display = "none"
}

document.getElementById("FilterCloseBtn").addEventListener("click", e => {
  filter_close()
  e.stopPropagation()
})

document.getElementById("FilterSave").addEventListener("click", ev => {
  const cond = {}

  cond.name = document.getElementById("FilterCondName").value
  const exts = document.getElementById("FilterCondExts").value
  cond.exts = exts && exts.split(/\s+/)
  const prefix = document.getElementById("FilterCondPrefix").value
  cond.prefix = prefix && prefix.split(/\s+/)

  fileFilter.filter(cond)
  filter_close()
  ev.preventDefault()
})

document.getElementById("FilterCancel").addEventListener("click", ev => {
  filterForm.reset()
  filter_close()
  ev.preventDefault()
})

document.getElementById("FilterForm").addEventListener("submit", e => {e.preventDefault()})

export {fileFilter}
