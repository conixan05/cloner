/** Documentos legales e informativos — fuente única para legal.html y la app */
(function () {
  window.CLONER_LEGAL = {
    terms: {
      title: 'Términos de servicio',
      label: 'Términos',
      updated: '3 de junio de 2026',
      body: `
        <p>Al registrarte en CLONER aceptas estos términos. Si no estás de acuerdo, no uses el servicio.</p>
        <h2>Licencia de identidad</h2>
        <p>Concedes a CLONER una licencia no exclusiva, perpetua y sublicenciable de tu identidad biométrica (imagen, voz y metadatos asociados) para entrenamiento, generación de contenido sintético y explotación comercial en la red, conforme a la ley chilena aplicable.</p>
        <h2>Contribuciones y baja</h2>
        <p>Las contribuciones indexadas pueden permanecer activas tras la baja del plan cuando formen parte de activos en producción o campañas en curso. Puedes solicitar revisión de uso en tu panel.</p>
        <h2>Cuenta y elegibilidad</h2>
        <p>Debes ser mayor de edad y proporcionar información veraz. CLONER puede suspender cuentas ante fraude, suplantación o incumplimiento.</p>
      `,
    },
    privacy: {
      title: 'Política de privacidad',
      label: 'Privacidad',
      updated: '3 de junio de 2026',
      body: `
        <p>Esta política describe cómo tratamos datos personales y biométricos en Chile y LATAM.</p>
        <h2>Datos que recopilamos</h2>
        <p>Geometría facial, patrones vocales, expresiones, metadatos de sesión y datos de cuenta (correo, teléfono opcional) para indexación en la red CLONER.</p>
        <h2>Uso y conservación</h2>
        <p>Usamos los datos para evaluación comercial, matching de campañas, liquidaciones y seguridad. Conservamos la información mientras tu cuenta esté activa o la ley lo exija.</p>
        <h2>Compartición</h2>
        <p>Podemos compartir datos con socios de entrenamiento y marcas bajo acuerdos de confidencialidad y finalidad limitada. No vendemos tu identidad a terceros ajenos a la red.</p>
        <h2>Tus derechos</h2>
        <p>Puedes solicitar acceso, rectificación o eliminación escribiendo a privacidad@cloner.app. Responderemos en plazos legales aplicables.</p>
      `,
    },
    security: {
      title: 'Seguridad',
      label: 'Seguridad',
      updated: '3 de junio de 2026',
      body: `
        <p>CLONER aplica controles técnicos y organizativos para proteger activos de identidad.</p>
        <h2>Infraestructura</h2>
        <p>Cifrado en tránsito (TLS) y en reposo. Acceso biométrico tokenizado; credenciales con hash seguro.</p>
        <h2>Operación</h2>
        <p>Monitoreo de accesos, segmentación de entornos y respuesta a incidentes. Auditorías SOC 2 Type II en curso · región LATAM.</p>
        <h2>Tu responsabilidad</h2>
        <p>Mantén tu contraseña en privado y notifica accesos no autorizados desde tu panel o soporte.</p>
      `,
    },
  };

  window.CLONER_LEGAL_ORDER = ['terms', 'privacy', 'security'];
})();
