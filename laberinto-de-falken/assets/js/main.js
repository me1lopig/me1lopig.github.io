// El laberinto de Falken · menú móvil y correo protegido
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
})();
