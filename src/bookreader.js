import { currentState } from './current_state.js'
import { msg_show } from './msgwindow.js'
import { 
  mediaURI,
  show_progress,
  hide_progress
} from './utils.js'

const bookreader = {
  prefetch_once(prefetch_offset_begin, prefetch_offset_end) {
    for (let prefetch_offset=prefetch_offset_begin; prefetch_offset<=prefetch_offset_end; prefetch_offset++) {
      const url = currentState.imglist[prefetch_offset]
      if (!url) { return }
      if (!currentState.bookreader.prefetched_urls.has(url)) {
        const img = document.createElement("img")
        img.src = mediaURI(url)
        currentState.bookreader.prefetched_urls.add(url)
      }
    }
  },

  prefetch_cache(prefetch_offset_begin, prefetch_offset_end) {
    for (let prefetch_offset=prefetch_offset_begin; prefetch_offset<=prefetch_offset_end; prefetch_offset++) {
      const url = currentState.imglist[prefetch_offset]
      if (!url) { return }
      if (!currentState.bookreader.prefetched_images.has(url)) {
        const img = document.createElement("img")
        img.src = mediaURI(url)
        currentState.bookreader.prefetched_images.set(url, img)
      }
    }
  },

  /**
   * Preload all images
   */
  async prefetch_cache_greedy() {
    if (!currentState.bookreader.preload_strategy.fetch == "greedy") { return }
    this.prefetch_cache(0, (currentState.imglist.length - 1))
    for (const i of currentState.bookreader.prefetched_images) {
      await i[1].decode()
    }
  },

  /**
   * Free all image cache and reset map.
   */
  discard_cache() {
    for (const i of currentState.bookreader.prefetched_images) {
      i[1].src = ""
    }
    currentState.bookreader.prefetched_images = new Map()
    currentState.bookreader.prefetched_urls = new Set()
  },

  /**
   * Returns page img element.
   * @param {number} page
   * @returns {HTMLImageElement}
   */
  img(page) {
    const url = currentState.imglist[page]
    if (!url) { return }
    let img
    switch (currentState.bookreader.preload_strategy.cache) {
      case "cache":
        if (!currentState.bookreader.prefetched_images.has(url)) {
          this.prefetch_cache(page, page)
        }
        return currentState.bookreader.prefetched_images.get(url)
        break
      default:
        img = document.createElement("img")
        img.src = mediaURI(url)
        return img
    }
  },

  async prefetch(page_index) {
    if (currentState.bookreader.preload_strategy.fetch === "none") { return }
    let prefetch_offset_begin, prefetch_offset_end
    switch (currentState.bookreader.preload_strategy.fetch) {
      case "ahead":
        prefetch_offset_begin = page_index + 1
        prefetch_offset_end = page_index + 2
        break
      case "greedy":
        return   // greedy mode already read all images.
    }

    switch (currentState.bookreader.preload_strategy.cache) {
      case "once":
        this.prefetch_once(prefetch_offset_begin, prefetch_offset_end)
        break
      case "cache":
        this.prefetch_cache(prefetch_offset_begin, prefetch_offset_end)
        break
    }

  },

  async show({greedy_load=false, at=0} = {}) {
    if (greedy_load && currentState.bookreader.preload_strategy.fetch == "greedy") {
      show_progress()
      await this.prefetch_cache_greedy()
      hide_progress()
    }

    currentState.currentView = "book"
    const br_box = document.getElementById("BookReaderBox")
    br_box.style.display = "block"
    br_box.style.height = window.innerHeight + "px"
    br_box.style.width = window.innerWidth + "px"
    currentState.bookreader.shown = true
    br_box.focus()
    this.draw(at)
  },

  show_with_state() {
    history.pushState({
      lwmp: true,
      type: "book"
    }, "")
    this.show({greedy_load: true})
  },

  hide({discard_cache=true} = {}) {
    const br_box = document.getElementById("BookReaderBox")
    br_box.style.display = "none"
    currentState.bookreader.shown = false
    if (discard_cache) { this.discard_cache() }
  },

  show_options() {
    const bro_box = document.getElementById("BookReaderOptionModalBox")
    bro_box.style.display = "block"
  },

  hide_options(e) {
    const bro_box = document.getElementById("BookReaderOptionModalBox")
    bro_box.style.display = "none"
    e.stopPropagation()
  },

  touch_callback(e) {
    const br_box = document.getElementById("BookReaderBox")
    const rect = br_box.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    const zone_width = rect.width / 5
    const zone_height = rect.height / 3

    if (y < zone_height) {
      this.show_options()
    } else {
      if (x < zone_width) {
        currentState.bookreader.rtl ? this.next2() : this.prev2()
      } else if (x < zone_width * 2) {
        currentState.bookreader.rtl ? this.next1() : this.prev1()
      } else if (x < zone_width * 3) {
        history.back()
      } else if (x < zone_width * 4) {
        currentState.bookreader.rtl ? this.prev1() : this.next1()
      } else {
        currentState.bookreader.rtl ? this.prev2() : this.next2()
      }
    }
  },

  async draw_page_spread({pagenum, container, page}) {
    if (page > currentState.imglist.length - 2) { page = currentState.imglist.length - 2 }
    const img1 = this.img(page)
    const img2 = this.img(page + 1)

    this.prefetch(page + 1)

    await img1.decode()
    await img2.decode()

    const aspect1 = img1.naturalWidth / img1.naturalHeight
    const aspect2 = img2.naturalWidth / img2.naturalHeight

    if (aspect1 > 1 || aspect2 > 1) {
      currentState.bookreader.force_single = true
      this.draw_page_single({pagenum, container, page})
      return
    } else {
      currentState.bookreader.force_single = false
    }

    container.replaceChildren()
    container.className = "book-spread"

    const wrapper = document.createElement("div")
    wrapper.className = "book-spread-wrapper book-wrapper"
    wrapper.style.flexDirection = currentState.bookreader.rtl ? "row-reverse" : "row"

    img1.style = ""
    img2.style = ""

    wrapper.appendChild(img1)
    wrapper.appendChild(img2)
    container.appendChild(wrapper)

    currentState.bookreader.page = page
    pagenum.value = page + 1
  },

  async draw_page_single({pagenum, container, page}) {
    if (page > currentState.imglist.length - 1) { page = currentState.imglist.length - 1 }
    const img = this.img(page)

    this.prefetch(page)

    img.decode().then(() => {
      container.replaceChildren()
      container.className = "book-single"
  
      const wrapper = document.createElement("div")
      wrapper.className = "book-single-wrapper book-wrapper"

      wrapper.appendChild(img)
      container.appendChild(wrapper)
  
      currentState.bookreader.page = page
      pagenum.value = page + 1
    })
  },

  draw(page=0) {
    const pagenum = document.getElementById("BookReaderPageNumber")
    const container = document.getElementById("BookReaderImages")

    if (page < 0) { page = 0 }

    currentState.bookreader.force_single = false
    if (currentState.bookreader.spread) {
      this.draw_page_spread({pagenum, container, page})
    } else {
      this.draw_page_single({pagenum, container, page})
    }
  },

  next1() {
    this.draw(currentState.bookreader.page + 1)
  },

  next2() {
    const pages = (currentState.bookreader.spread && !currentState.bookreader.force_single) ? 2 : 1
    this.draw(currentState.bookreader.page + pages)
  },

  prev1() {
    this.draw(currentState.bookreader.page - 1)
  },

  prev2() {
    const pages = (currentState.bookreader.spread && !currentState.bookreader.force_single) ? 2 : 1
    this.draw(currentState.bookreader.page - pages)
  },

  opt_spread(e) {
    currentState.bookreader.spread = !currentState.bookreader.spread
    this.draw(currentState.bookreader.page)
    e.preventDefault()
  },

  opt_rtl(e) {
    currentState.bookreader.rtl = !currentState.bookreader.rtl
    this.draw(currentState.bookreader.page)
    e.preventDefault()
  },

  opt_jump(e) {
    const pagenum = document.getElementById("BookReaderPageNumber")
    const target_page = pagenum.value || 1
    this.draw(Number(target_page) - 1)
    e.preventDefault()
  }
}

export {bookreader}
