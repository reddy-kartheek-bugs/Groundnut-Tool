document.addEventListener('DOMContentLoaded', function () {
  var retryBtn = document.getElementById('offline-retry-btn')
  if (retryBtn) {
    retryBtn.addEventListener('click', function () {
      window.location.reload()
    })
  }
})

window.addEventListener('online', function () {
  window.location.reload()
})
