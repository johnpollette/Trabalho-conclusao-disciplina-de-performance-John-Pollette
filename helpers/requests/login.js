import http from 'k6/http';

const baseUrl = (__ENV.BASE_URL || 'http://localhost:3000').replace(/\/+$/, '');

function autenticarUsuario(usuario, senha){
    return http.post(
  `${baseUrl}/auth/login`,
  JSON.stringify({
    email: usuario,
    password: senha
  }),
  {
    headers: {
      'Content-Type': 'application/json'
            }
        }
    )
}





export default autenticarUsuario