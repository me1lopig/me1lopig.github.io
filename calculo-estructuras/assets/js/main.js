// Cálculo de Estructuras · menú móvil, correo protegido y vídeos con carga diferida
(function () {
  document.documentElement.classList.remove('sin-js');

  var boton = document.querySelector('.menu-boton');
  var nav = document.getElementById('menu');
  if (boton && nav) {
    boton.addEventListener('click', function () {
      var abierto = nav.classList.toggle('abierto');
      boton.setAttribute('aria-expanded', abierto ? 'true' : 'false');
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('abierto')) {
        nav.classList.remove('abierto');
        boton.setAttribute('aria-expanded', 'false');
        boton.focus();
      }
    });
  }

  // El correo se compone al pulsar para que no aparezca en el HTML y no lo recojan los bots.
  document.querySelectorAll('[data-usuario][data-dominio]').forEach(function (el) {
    el.addEventListener('click', function () {
      var correo = el.getAttribute('data-usuario') + '@' + el.getAttribute('data-dominio');
      var enlace = document.createElement('a');
      enlace.href = 'mailto:' + correo;
      enlace.textContent = correo;
      el.replaceWith(enlace);
      enlace.focus();
    });
  });

  // Vídeos: YouTube solo se carga (sin cookies) cuando se pulsa el botón de reproducir.
  document.querySelectorAll('.video-reproducir[data-video]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      var id = a.getAttribute('data-video');
      var marco = a.parentElement;
      var iframe = document.createElement('iframe');
      iframe.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0';
      iframe.title = a.getAttribute('aria-label') || 'Vídeo de YouTube';
      iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
      iframe.allowFullscreen = true;
      marco.innerHTML = '';
      marco.appendChild(iframe);
    });
  });
})();
