const msg_show = function(text, type="info", error=null) {
  const box = document.getElementById("MsgBox")
  box.innerText = text
  if (type === "err") {
    box.className = "msgshow_err"
    if (error) {
      console.error(error)
    }
  } else {
    box.className = "msgshow_info"
  }

  setTimeout(
    ()=> {
      box.className = "msghide"
    }, 3000
  )
}

export {msg_show}