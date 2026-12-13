import http from "k6/http";
import { sleep, check } from "k6";
import exec from 'k6/execution';
import { SharedArray } from 'k6/data';
import { Trend, Counter,Rate } from 'k6/metrics';
import autenticarUsuario from "../../helpers/requests/login.js";

 const applicationErrors = new Rate('application_errors');
 const trackApplicationError = (response) => {
     applicationErrors.add(response.status === 0 || response.status >= 500);
 };

// criando variavel de ambiente
const baseUrl = __ENV.BASE_URL || 'http://localhost:3000/api-docs/#/default/';

//Metricas customizadas
const postCadUserDuration = new Trend('post_cadastrouser_duration')
const postCadUserReqs = new Counter('post_cadastrouser_reqs')
const postCadUserFailed = new Rate('post_cadastrouser_failed')

//Usando a SharedArray para consumir data
const nomeUsuarioRandom = new SharedArray('nomeUsuarioRandom', function(){
  return JSON.parse(open('../../fixtures/massaDeDadosUsuarios.json'));
})

export const options = {
  //se quiser configurar rumpup ou rampdown deve colocar stages
  // estages e igual arrays com varios componentes
  //cada componente tera 2 valores duration e targe
  //na primeira linha por exemplo diz que apos 5seg teremos 10 usuarios
  //cada duration seria um step
  // nas durations abaixo explica uma ramp completa iniciando em 5 seg no total de 10 users
  //depois mantendo por 10 seg com 10 users
  //e por fim chegando a 0 users em 3seg
  stages:[
  {duration:'5s' ,target: 10 },
  {duration: '10s', target: 10 },
  {duration: '3s', target: 0 }
  ],
  //colocando threshould
  thresholds: {
    http_req_duration: ['avg<=400'],
    application_errors: ['rate<=0.01']
} 
    
};

export function setup(){
    // Endpoint autenticar usuario com modularizacao
let usuarioLogin = autenticarUsuario('john@example.com', '123456')

 trackApplicationError(usuarioLogin);
 check(usuarioLogin, {'Login usuario status code deve ser 200': (response) => response.status === 200})
 sleep(0.5);

 return usuarioLogin.json('token')

}

export default function (data) {
    //Endpoint status da aplicacao
    let resStatus = http.get(`${baseUrl}status`);
    trackApplicationError(resStatus);
    check(resStatus, {
        'O status code do endpoint status da aplicacao deve ser 200': (response) => response.status === 200,
    });
    sleep(1);

    //Endpoint cadastrar usuario
    const userName = nomeUsuarioRandom[Math.floor(Math.random() * nomeUsuarioRandom.length)].name
    let CadUsuario = http.post(
        `${baseUrl}/post_auth_register`,
        JSON.stringify({
            name: `${userName}_${Date.now()}`,
            email: `${userName}_${Date.now()}@example.com`,
            password: "654321"
}),
        {
            headers: {
                'Content-Type': 'application/json',
                 
            }
        }
)
trackApplicationError(CadUsuario);
check(CadUsuario, {'O status code do endpoint cadastrar Usuario  deve ser 200': (response) => response.status === 200})
//swagger fala que o ersponse de usuario criado seria 201, porem o retorno correto e 200 
sleep(0.5);


const usuarioEmail = CadUsuario.json('name')
const usuarioPassword = CadUsuario.json('password')

//Alimentar metrica Cadastrar usuario.
postCadUserDuration.add(CadUsuario.timings.duration)
postCadUserReqs.add(1)
postCadUserFailed.add(CadUsuario.status <200 || CadUsuario.status >=400)


 //endpoint usuario autenticado
 let usuarioAuth = http.get(
    `${baseUrl}get_auth_me`,
    {
        headers:{
            Authorization: `Bearer ${data}`
        }
    }
 )
 trackApplicationError(usuarioAuth);
 console.log(usuarioAuth.name)
 check(usuarioAuth, {'Usuario autenticado status code deve ser 200': (response) => response.status === 200})
 sleep(0.5);
}

      