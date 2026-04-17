/** Código de error de Firebase Auth (`FirebaseError.code`). */
export function firebaseAuthCode(e: unknown): string {
  if (e && typeof e === 'object' && 'code' in e) {
    return String((e as { code: string }).code);
  }
  return '';
}

export function registerErrorMessage(e: unknown): string {
  const code = firebaseAuthCode(e);
  const map: Record<string, string> = {
    'auth/configuration-not-found':
      'Auth no está operativo en el proyecto. Pasos: (1) Firebase Console → Authentication → Comenzar. (2) Google Cloud, mismo proyecto → APIs → activar "Identity Toolkit API". (3) Google Cloud → Credenciales → tu API key del navegador → si tiene "Restricciones de API", añade Identity Toolkit o pon "Sin restricciones" para probar. (4) Firebase → Ajustes del proyecto → vuelve a copiar el objeto firebaseConfig si dudas.',
    'auth/operation-not-allowed':
      'El método Email/contraseña no está activado. En Firebase Console: Authentication → Sign-in method → activa Email/Password.',
    'auth/email-already-in-use': 'Ese correo ya está registrado.',
    'auth/invalid-email': 'El correo no es válido.',
    'auth/weak-password': 'La contraseña es demasiado débil.',
    'auth/network-request-failed': 'Error de red. Comprueba tu conexión.',
  };
  if (map[code]) {
    return map[code];
  }
  return code
    ? `No se pudo crear la cuenta (${code}).`
    : 'No se pudo crear la cuenta. Revisa la consola del navegador (F12).';
}

export function loginErrorMessage(e: unknown): string {
  const code = firebaseAuthCode(e);
  const map: Record<string, string> = {
    'auth/configuration-not-found':
      'Auth no está operativo: Authentication → Comenzar; Identity Toolkit API activa; revisa restricciones de la API key en Google Cloud.',
    'auth/operation-not-allowed':
      'El proveedor que intentas usar no está activado en Firebase (Authentication → Sign-in method).',
    'auth/invalid-email': 'El correo no es válido.',
    'auth/user-disabled': 'Esta cuenta está deshabilitada.',
    'auth/user-not-found': 'No existe un usuario con ese correo.',
    'auth/wrong-password': 'Contraseña incorrecta.',
    'auth/invalid-credential': 'Correo o contraseña incorrectos.',
    'auth/popup-closed-by-user': 'Se cerró la ventana de Google antes de completar el acceso.',
    'auth/popup-blocked': 'El navegador bloqueó la ventana emergente de Google.',
    'auth/cancelled-popup-request': 'Ya hay una ventana de acceso de Google abierta.',
    'auth/too-many-requests': 'Demasiados intentos. Prueba más tarde.',
    'auth/network-request-failed': 'Error de red. Comprueba tu conexión.',
  };
  if (map[code]) {
    return map[code];
  }
  return code
    ? `No se pudo iniciar sesión (${code}).`
    : 'No se pudo iniciar sesión. Revisa los datos.';
}
