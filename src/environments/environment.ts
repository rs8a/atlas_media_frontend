// Función para obtener la URL base del API automáticamente
function getApiUrl(): string {
  // Si estamos en el navegador, usa la URL actual del servidor
  if (typeof window !== 'undefined') {
    const origin = window.location.origin;
    const url = new URL(origin);
    
    // Si el frontend está en el puerto 80/443 (HTTP/HTTPS estándar)
    // y el backend está en 3000, usa el puerto 3000
    const isStandardPort = !url.port || url.port === '80' || url.port === '443';
    
    if (isStandardPort) {
      // Backend en puerto 3000
      return `${url.protocol}//${url.hostname}:3000/api`;
    }
    
    // Si frontend y backend están en el mismo servidor/puerto
    return `${origin}/api`;
  }
  
  // Fallback para SSR o casos especiales
  return 'http://localhost:3000/api';
}

export const environment = {
  production: true,
  apiUrl: getApiUrl()
};
