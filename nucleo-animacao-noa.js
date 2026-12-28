

/* ============================================================================
   NÚCLEO DE MOVIMENTO E ANIMAÇÃO — NOA (v1.0)
   Um jogo criado por Tapazaki · núcleo de animação em camadas para VRM 1.0
   Sem dependências além de three.js + @pixiv/three-vrm (já embutidos na página).
   Biblioteca: clipes de corpo inteiro + gestos de camada superior + camada
   procedural (respiração, piscar, olhar, boca/fala, emoção).
   ========================================================================== */
(function(global){
'use strict';
var G = Math.PI / 180;

var REPOUSO = {
  hips:[0,0,0], spine:[1,0,0], chest:[1,0,0], upperChest:[0,0,0], neck:[2,0,0], head:[-2,0,0],
  leftShoulder:[0,0,0], leftUpperArm:[-3,0,-72], leftLowerArm:[-10,0,0], leftHand:[0,0,0],
  rightShoulder:[0,0,0], rightUpperArm:[-3,0,72], rightLowerArm:[-10,0,0], rightHand:[0,0,0],
  leftUpperLeg:[0,0,-1.5], leftLowerLeg:[0,0,0], leftFoot:[0,0,0], leftToes:[0,0,0],
  rightUpperLeg:[0,0,1.5], rightLowerLeg:[0,0,0], rightFoot:[0,0,0], rightToes:[0,0,0]
};

/* Curl dos dedos: em T-pose a palma olha para baixo; esquerda fecha com Z negativo, direita com Z positivo. */
function dedos(lado, f, indexEsticado){
  var s = (lado === 'left') ? -1 : 1;
  var g = {};
  ['Index','Middle','Ring','Little'].forEach(function(n){
    var k = (indexEsticado && n === 'Index') ? 0 : f;
    g[lado + n + 'Proximal'] = [0, 0, s * 58 * k];
    g[lado + n + 'Intermediate'] = [0, 0, s * 72 * k];
    g[lado + n + 'Distal'] = [0, 0, s * 52 * k];
  });
  g[lado + 'ThumbMetacarpal'] = [0, 0, s * 18 * f];
  g[lado + 'ThumbProximal'] = [0, 0, s * 42 * f];
  g[lado + 'ThumbDistal'] = [0, 0, s * 48 * f];
  return g;
}
var DEDOS_REL = Object.assign({}, dedos('left', 0.28), dedos('right', 0.28));

function p(o){
  var r = {}, k;
  for (k in REPOUSO) r[k] = REPOUSO[k].slice();
  for (k in DEDOS_REL) r[k] = DEDOS_REL[k].slice();
  if (o) for (k in o) r[k] = o[k].slice();
  return r;
}

function bracosCameraPose(){
  var o = {
    leftUpperArm:[-43,0,-60], leftLowerArm:[-87,0,0], leftHand:[0,0,-10],
    rightUpperArm:[-41,0,62], rightLowerArm:[-89,0,0], rightHand:[0,0,10]
  };
  Object.assign(o, dedos('left', 0.85), dedos('right', 0.9));
  return o;
}

function poseSentada(){
  var o = {
    spine:[2,0,0], chest:[1,0,0], upperChest:[0,0,0], neck:[2,0,0], head:[-2,0,0],
    leftUpperLeg:[-82,0,-3], leftLowerLeg:[84,0,0], leftFoot:[-2,0,0], leftToes:[0,0,0],
    rightUpperLeg:[-82,0,3], rightLowerLeg:[84,0,0], rightFoot:[-2,0,0], rightToes:[0,0,0],
    leftUpperArm:[-22,0,-64], leftLowerArm:[-52,0,0], leftHand:[0,0,-6],
    rightUpperArm:[-22,0,64], rightLowerArm:[-52,0,0], rightHand:[0,0,6]
  };
  Object.assign(o, dedos('left', 0.5), dedos('right', 0.5));
  return o;
}


function poseDormindo(){
  var o = {
    hips:[-90,0,0], spine:[1,0,0], chest:[1,0,0], upperChest:[0,0,0], neck:[0,0,0], head:[-3,0,0],
    leftUpperLeg:[-2,0,-3], leftLowerLeg:[5,0,0], leftFoot:[8,0,0],
    rightUpperLeg:[-2,0,3], rightLowerLeg:[5,0,0], rightFoot:[8,0,0],
    leftUpperArm:[-4,0,-68], leftLowerArm:[-18,0,0], leftHand:[0,0,0],
    rightUpperArm:[-4,0,68], rightLowerArm:[-18,0,0], rightHand:[0,0,0]
  };
  Object.assign(o, dedos('left', 0.32), dedos('right', 0.32));
  return o;
}

function poseVisaoCama(){
  var o = {
    hips:[-90,0,0], spine:[2,0,0], chest:[1,0,0], upperChest:[0,0,0], neck:[2,0,0], head:[-4,0,0],
    leftUpperLeg:[-6,0,-3], leftLowerLeg:[8,0,0], leftFoot:[8,0,0],
    rightUpperLeg:[-26,0,4], rightLowerLeg:[40,0,0], rightFoot:[4,0,0],
    leftUpperArm:[-6,0,-62], leftLowerArm:[-26,0,0], leftHand:[0,0,0],
    rightUpperArm:[0,78,-12], rightLowerArm:[0,22,0], rightHand:[0,-8,0]
  };
  Object.assign(o, dedos('left', 0.35), dedos('right', 0.55));
  return o;
}

/* ---------- passadas (procedurais para andar / andar com câmera) ---------- */
function passoAndar(dir, cam){
  var f = dir >= 0, A = f ? 'left' : 'right', B = f ? 'right' : 'left', o = {};
  o[A + 'UpperLeg'] = [-26, 0, f ? -1.5 : 1.5];
  o[A + 'LowerLeg'] = [8, 0, 0]; o[A + 'Foot'] = [10, 0, 0];
  o[B + 'UpperLeg'] = [22, 0, f ? 1.5 : -1.5];
  o[B + 'LowerLeg'] = [16, 0, 0]; o[B + 'Foot'] = [-6, 0, 0];
  o.spine = [3.5, 0, 0]; o.chest = [2, 0, 0];
  if (cam) Object.assign(o, bracosCameraPose());
  else {
    o.leftUpperArm = f ? [18, 0, -72] : [-24, 0, -72];
    o.rightUpperArm = f ? [-24, 0, 72] : [18, 0, 72];
    o.leftLowerArm = f ? [-18, 0, 0] : [-26, 0, 0];
    o.rightLowerArm = f ? [-26, 0, 0] : [-18, 0, 0];
  }
  return { o:o, raiz:[0, -0.012, 0] };
}
function passandoAndar(dir, cam){
  var f = dir >= 0, A = f ? 'left' : 'right', B = f ? 'right' : 'left', o = {};
  o[A + 'UpperLeg'] = [4, 0, f ? -1.5 : 1.5]; o[A + 'LowerLeg'] = [4, 0, 0]; o[A + 'Foot'] = [0, 0, 0];
  o[B + 'UpperLeg'] = [-12, 0, f ? 1.5 : -1.5]; o[B + 'LowerLeg'] = [42, 0, 0]; o[B + 'Foot'] = [-8, 0, 0];
  o.spine = [3, 0, f ? 1.2 : -1.2]; o.chest = [2, 0, 0];
  if (cam) Object.assign(o, bracosCameraPose());
  else {
    o.leftUpperArm = [4, 0, -72]; o.rightUpperArm = [-4, 0, 72];
    o.leftLowerArm = [-16, 0, 0]; o.rightLowerArm = [-16, 0, 0];
  }
  return { o:o, raiz:[0, 0.012, 0] };
}
function passoCorrida(dir){
  var f = dir >= 0, A = f ? 'left' : 'right', B = f ? 'right' : 'left', o = {};
  o[A + 'UpperLeg'] = [-48, 0, f ? -2 : 2]; o[A + 'LowerLeg'] = [28, 0, 0]; o[A + 'Foot'] = [8, 0, 0];
  o[B + 'UpperLeg'] = [35, 0, f ? 2 : -2]; o[B + 'LowerLeg'] = [76, 0, 0]; o[B + 'Foot'] = [-12, 0, 0];
  o.spine = [10, 0, 0]; o.chest = [4, 0, 0]; o.head = [-6, 0, 0];
  o.leftUpperArm = f ? [36, 0, -66] : [-52, 0, -66];
  o.rightUpperArm = f ? [-52, 0, 66] : [36, 0, 66];
  o.leftLowerArm = [-78, 0, 0]; o.rightLowerArm = [-92, 0, 0];
  Object.assign(o, dedos('left', 0.7), dedos('right', 0.7));
  return { o:o, raiz:[0, -0.022, 0] };
}
function passandoCorrida(dir){
  var f = dir >= 0, A = f ? 'left' : 'right', B = f ? 'right' : 'left', o = {};
  o[A + 'UpperLeg'] = [8, 0, f ? -2 : 2]; o[A + 'LowerLeg'] = [38, 0, 0]; o[A + 'Foot'] = [-8, 0, 0];
  o[B + 'UpperLeg'] = [-18, 0, f ? 2 : -2]; o[B + 'LowerLeg'] = [92, 0, 0]; o[B + 'Foot'] = [-12, 0, 0];
  o.spine = [11, 0, f ? 2 : -2]; o.chest = [4, 0, 0]; o.head = [-6, 0, 0];
  o.leftUpperArm = [-10, 0, -66]; o.rightUpperArm = [-8, 0, 66];
  o.leftLowerArm = [-86, 0, 0]; o.rightLowerArm = [-86, 0, 0];
  Object.assign(o, dedos('left', 0.7), dedos('right', 0.7));
  return { o:o, raiz:[0, 0.03, 0] };
}

/* ============================== BIBLIOTECA ============================== */
var CLIPES = {

  /* ---------- CORPO INTEIRO / BASE ---------- */
  idle: {
    nome:'Parada (idle)', tipo:'corpo', loop:true, duracao:4, categoria:'base',
    descricao:'Parada respirando, peso do corpo oscilando de leve, braços relaxados ao lado do corpo.',
    quandoUsar:'Estado padrão quando ela está de pé sem fazer nada. O núcleo volta para cá sozinho.',
    exemplo:'nucleo.tocar("idle")',
    quadros:[
      {t:0, o:{}},
      {t:1, o:{spine:[1.6,0,0.5], chest:[2.2,0,0], head:[-1.2,1.2,0.6], leftUpperArm:[-3,0,-71.4], rightUpperArm:[-3,0,71.4]}, raiz:[0,0.004,0]},
      {t:2, o:{spine:[1,0,-0.5], chest:[1,0,0], head:[-2.4,-1.2,-0.4]}, raiz:[0,0.002,0]},
      {t:3, o:{spine:[1.8,0,-0.6], chest:[2.4,0,0], head:[-1.4,0.6,0.8], leftUpperArm:[-2,0,-72.4], rightUpperArm:[-2,0,72.4]}, raiz:[0,0.005,0]},
      {t:4, o:{}}
    ]
  },

  andar: {
    nome:'Andar', tipo:'corpo', loop:true, duracao:1.0, categoria:'locomoção',
    descricao:'Ciclo de caminhada em duas passadas (esquerda/direita), braços balançando em oposição às pernas, tronco levemente inclinado.',
    quandoUsar:'Chamado automaticamente por irPara(); o núcleo move o personagem e gira o corpo na direção do destino.',
    exemplo:'nucleo.irPara("canto_janela")',
    quadros:[
      {t:0, o:passoAndar(1,false).o, raiz:passoAndar(1,false).raiz},
      {t:0.25, o:passandoAndar(1,false).o, raiz:passandoAndar(1,false).raiz},
      {t:0.5, o:passoAndar(-1,false).o, raiz:passoAndar(-1,false).raiz},
      {t:0.75, o:passandoAndar(-1,false).o, raiz:passandoAndar(-1,false).raiz},
      {t:1.0, o:passoAndar(1,false).o, raiz:passoAndar(1,false).raiz}
    ]
  },

  andar_camera: {
    nome:'Andar segurando a câmera', tipo:'corpo', loop:true, duracao:1.0, categoria:'locomoção',
    descricao:'Mesma caminhada, mas com os dois braços segurando a câmera na altura do peito.',
    quandoUsar:'Automático quando ela está com a câmera na mão e recebe irPara().',
    exemplo:'nucleo.pegarCamera().then(()=>nucleo.irPara("canto_janela"))',
    quadros:[
      {t:0, o:passoAndar(1,true).o, raiz:passoAndar(1,true).raiz},
      {t:0.25, o:passandoAndar(1,true).o, raiz:passandoAndar(1,true).raiz},
      {t:0.5, o:passoAndar(-1,true).o, raiz:passoAndar(-1,true).raiz},
      {t:0.75, o:passandoAndar(-1,true).o, raiz:passandoAndar(-1,true).raiz},
      {t:1.0, o:passoAndar(1,true).o, raiz:passoAndar(1,true).raiz}
    ]
  },

  correr: {
    nome:'Correr', tipo:'corpo', loop:true, duracao:0.64, categoria:'locomoção',
    descricao:'Corrida com passadas largas, joelhos altos, braços dobrados e tronco inclinado à frente.',
    quandoUsar:'irPara(destino, {correndo:true}).',
    exemplo:'nucleo.irPara("canto_porta", {correndo:true})',
    quadros:[
      {t:0, o:passoCorrida(1).o, raiz:passoCorrida(1).raiz},
      {t:0.16, o:passandoCorrida(1).o, raiz:passandoCorrida(1).raiz},
      {t:0.32, o:passoCorrida(-1).o, raiz:passoCorrida(-1).raiz},
      {t:0.48, o:passandoCorrida(-1).o, raiz:passandoCorrida(-1).raiz},
      {t:0.64, o:passoCorrida(1).o, raiz:passoCorrida(1).raiz}
    ]
  },

  segurar_camera: {
    nome:'Segurando a câmera', tipo:'corpo', loop:true, duracao:3, categoria:'câmera',
    descricao:'De pé, com os dois braços à frente segurando a câmera na altura do peito, respirando devagar.',
    quandoUsar:'Estado automático depois de pegarCamera(); é a base para tirarFoto().',
    exemplo:'nucleo.pegarCamera()',
    quadros:[
      {t:0, o:bracosCameraPose()},
      {t:1.5, o:Object.assign({}, bracosCameraPose(), {chest:[2.4,0,0], spine:[1.6,0,0.4], head:[-1.4,0.8,0.4]}), raiz:[0,0.004,0]},
      {t:3, o:bracosCameraPose()}
    ]
  },

  pegar_camera: {
    nome:'Pegar a câmera', tipo:'corpo', loop:false, duracao:2.2, categoria:'câmera', fim:'segurar_camera',
    descricao:'Ela se abaixa, estica a mão direita até a superfície à frente, fecha os dedos na câmera, levanta e passa a segurá-la com as duas mãos.',
    quandoUsar:'pegarCamera(). A câmera (objeto definido em definirCamera) é presa à mão direita no quadro 0,95 s (evento "pegarCamera").',
    exemplo:'nucleo.pegarCamera()',
    quadros:[
      {t:0, o:{}},
      {t:0.45, o:Object.assign({spine:[16,0,0], chest:[10,0,0], upperChest:[4,0,0], head:[9,0,0], neck:[6,0,0],
        leftUpperLeg:[-18,0,-1.5], leftLowerLeg:[26,0,0], leftFoot:[-8,0,0],
        rightUpperLeg:[-18,0,1.5], rightLowerLeg:[26,0,0], rightFoot:[-8,0,0],
        rightUpperArm:[-58,0,66], rightLowerArm:[-22,0,0], rightHand:[-8,0,0], leftUpperArm:[10,0,-70], leftLowerArm:[-16,0,0]}, dedos('right', 0.08)), raiz:[0,-0.10,0]},
      {t:0.95, o:Object.assign({spine:[24,0,0], chest:[12,0,0], upperChest:[4,0,0], head:[7,0,0], neck:[6,0,0],
        leftUpperLeg:[-28,0,-1.5], leftLowerLeg:[40,0,0], leftFoot:[-12,0,0],
        rightUpperLeg:[-28,0,1.5], rightLowerLeg:[40,0,0], rightFoot:[-12,0,0],
        rightUpperArm:[-72,0,64], rightLowerArm:[-8,0,0], rightHand:[-14,0,0], leftUpperArm:[14,0,-70], leftLowerArm:[-20,0,0]}, dedos('right', 0.95)), raiz:[0,-0.17,0], evento:'pegarCamera'},
      {t:1.35, o:Object.assign({spine:[10,0,0], chest:[5,0,0], upperChest:[2,0,0], head:[2,0,0],
        leftUpperLeg:[-12,0,-1.5], leftLowerLeg:[18,0,0], leftFoot:[-6,0,0],
        rightUpperLeg:[-12,0,1.5], rightLowerLeg:[18,0,0], rightFoot:[-8,0,0],
        rightUpperArm:[-46,0,63], rightLowerArm:[-72,0,0], leftUpperArm:[-40,0,-61], leftLowerArm:[-72,0,0]}, dedos('left', 0.7), dedos('right', 0.85)), raiz:[0,-0.08,0]},
      {t:1.8, o:Object.assign({spine:[1,0,0], chest:[2.4,0,0]}, bracosCameraPose()), raiz:[0,0.004,0]},
      {t:2.2, o:bracosCameraPose()}
    ]
  },

  guardar_camera: {
    nome:'Guardar a câmera', tipo:'corpo', loop:false, duracao:2.0, categoria:'câmera', fim:'idle',
    descricao:'Ela se abaixa de novo, solta a câmera na superfície à frente e volta a ficar de pé, com as mãos livres.',
    quandoUsar:'guardarCamera(). A câmera volta para o lugar de origem no quadro 0,95 s (evento "soltarCamera").',
    exemplo:'nucleo.guardarCamera()',
    quadros:[
      {t:0, o:bracosCameraPose()},
      {t:0.45, o:Object.assign({spine:[16,0,0], chest:[10,0,0], upperChest:[4,0,0], head:[9,0,0], neck:[6,0,0],
        leftUpperLeg:[-18,0,-1.5], leftLowerLeg:[26,0,0], leftFoot:[-8,0,0],
        rightUpperLeg:[-18,0,1.5], rightLowerLeg:[26,0,0], rightFoot:[-8,0,0],
        rightUpperArm:[-58,0,66], rightLowerArm:[-24,0,0], rightHand:[-8,0,0], leftUpperArm:[-18,0,-66], leftLowerArm:[-48,0,0]}, dedos('left', 0.6), dedos('right', 0.9)), raiz:[0,-0.10,0]},
      {t:0.95, o:Object.assign({spine:[24,0,0], chest:[12,0,0], upperChest:[4,0,0], head:[7,0,0], neck:[6,0,0],
        leftUpperLeg:[-28,0,-1.5], leftLowerLeg:[40,0,0], leftFoot:[-12,0,0],
        rightUpperLeg:[-28,0,1.5], rightLowerLeg:[40,0,0], rightFoot:[-12,0,0],
        rightUpperArm:[-72,0,64], rightLowerArm:[-8,0,0], rightHand:[-14,0,0], leftUpperArm:[8,0,-70], leftLowerArm:[-18,0,0]}, dedos('right', 0.12)), raiz:[0,-0.17,0], evento:'soltarCamera'},
      {t:1.4, o:{spine:[10,0,0], chest:[6,0,0], head:[2,0,0], leftUpperLeg:[-14,0,-1.5], leftLowerLeg:[20,0,0], leftFoot:[-6,0,0], rightUpperLeg:[-14,0,1.5], rightLowerLeg:[20,0,0], rightFoot:[-6,0,0]}, raiz:[0,-0.07,0]},
      {t:2.0, o:{}}
    ]
  },

  sentar: {
    nome:'Sentar', tipo:'corpo', loop:false, duracao:1.4, categoria:'cama', fim:'sentada',
    descricao:'A partir de pé, ela dobra os joelhos, inclina o tronco à frente e senta na beirada (da cama ou de uma cadeira), com as mãos apoiadas nas coxas.',
    quandoUsar:'sentarNoLugar() ou irPara("cama_sentar") seguido de tocar("sentar").',
    exemplo:'nucleo.sentarNoLugar()',
    quadros:[
      {t:0, o:{}},
      {t:0.55, o:{spine:[14,0,0], chest:[8,0,0], head:[4,0,0], leftUpperLeg:[-42,0,-2], leftLowerLeg:[50,0,0], leftFoot:[-8,0,0], rightUpperLeg:[-42,0,2], rightLowerLeg:[50,0,0], rightFoot:[-8,0,0], leftUpperArm:[-26,0,-66], leftLowerArm:[-36,0,0], rightUpperArm:[-26,0,66], rightLowerArm:[-36,0,0]}, raiz:[0,-0.18,0]},
      {t:1.05, o:Object.assign({}, poseSentada(), {spine:[8,0,0], chest:[4,0,0]}), raiz:[0,-0.41,0]},
      {t:1.4, o:poseSentada(), raiz:[0,-0.40,0]}
    ]
  },

  sentada: {
    nome:'Sentada (idle)', tipo:'corpo', loop:true, duracao:4, categoria:'cama',
    descricao:'Sentada na beirada, joelhos dobrados, pés no chão, mãos nas coxas, respirando de leve.',
    quandoUsar:'Automático depois de tocar("sentar"); usar levantar para sair.',
    exemplo:'nucleo.tocar("sentar")',
    quadros:[
      {t:0, o:poseSentada(), raiz:[0,-0.40,0]},
      {t:2, o:Object.assign({}, poseSentada(), {chest:[2.2,0,0], head:[-1.2,1.2,0.6]}), raiz:[0,-0.40,0]},
      {t:4, o:poseSentada(), raiz:[0,-0.40,0]}
    ]
  },

  levantar: {
    nome:'Levantar', tipo:'corpo', loop:false, duracao:1.2, categoria:'cama', fim:'idle',
    descricao:'A partir de sentada, ela inclina o tronco à frente, empurra com as pernas e volta a ficar de pé.',
    quandoUsar:'levantar() — chamado também automaticamente se ela receber irPara() sentada.',
    exemplo:'nucleo.levantar()',
    quadros:[
      {t:0, o:poseSentada(), raiz:[0,-0.40,0]},
      {t:0.5, o:{spine:[18,0,0], chest:[8,0,0], head:[4,0,0], leftUpperLeg:[-48,0,-2], leftLowerLeg:[56,0,0], leftFoot:[-10,0,0], rightUpperLeg:[-48,0,2], rightLowerLeg:[56,0,0], rightFoot:[-10,0,0], leftUpperArm:[-26,0,-66], leftLowerArm:[-36,0,0], rightUpperArm:[-26,0,66], rightLowerArm:[-36,0,0]}, raiz:[0,-0.24,0]},
      {t:0.95, o:{spine:[6,0,0], chest:[3,0,0], leftUpperLeg:[-12,0,-1.5], leftLowerLeg:[16,0,0], rightUpperLeg:[-12,0,1.5], rightLowerLeg:[16,0,0]}, raiz:[0,-0.05,0]},
      {t:1.2, o:{}}
    ]
  },

  /* ---------- GESTOS (camada superior; pernas continuam o que estiverem fazendo) ---------- */
  acenar: {
    nome:'Acenar (dar tchau)', tipo:'gesto', loop:false, duracao:2.6, categoria:'cumprimento',
    descricao:'Ela levanta o braço direito ao lado da cabeça e balança o antebraço e a mão duas vezes, sorrindo.',
    quandoUsar:'Cumprimentar, chamar atenção, dizer tchau.',
    exemplo:'nucleo.gesto("acenar")',
    quadros:[
      {t:0, o:{}},
      {t:0.4, o:Object.assign({rightUpperArm:[-12,0,-100], rightLowerArm:[-46,0,0], rightHand:[0,0,-10], head:[-1,2,4], chest:[1,4,0]}, dedos('right', 0.05)), raiz:[0,0,0]},
      {t:0.65, o:Object.assign({rightUpperArm:[-12,0,-108], rightLowerArm:[-46,0,0], rightHand:[0,0,-22], head:[-1,2,5], chest:[1,4,0]}, dedos('right', 0.05))},
      {t:0.9, o:Object.assign({rightUpperArm:[-12,0,-96], rightLowerArm:[-46,0,0], rightHand:[0,0,16], head:[-1,2,3], chest:[1,4,0]}, dedos('right', 0.05))},
      {t:1.15, o:Object.assign({rightUpperArm:[-12,0,-108], rightLowerArm:[-46,0,0], rightHand:[0,0,-22], head:[-1,2,5], chest:[1,4,0]}, dedos('right', 0.05))},
      {t:1.4, o:Object.assign({rightUpperArm:[-12,0,-96], rightLowerArm:[-46,0,0], rightHand:[0,0,16], head:[-1,2,3], chest:[1,4,0]}, dedos('right', 0.05))},
      {t:1.7, o:Object.assign({rightUpperArm:[-12,0,-104], rightLowerArm:[-44,0,0], rightHand:[0,0,-10], head:[-1,1,2]}, dedos('right', 0.05))},
      {t:2.2, o:{rightUpperArm:[-16,0,-58], rightLowerArm:[-30,0,0], head:[-1,1,1]}},
      {t:2.6, o:{}}
    ]
  },

  concordar: {
    nome:'Concordar (sim)', tipo:'gesto', loop:false, duracao:1.5, categoria:'comunicação',
    descricao:'Dois acenos de cabeça lentos, com um leve sorriso.',
    quandoUsar:'Responder "sim", aprovar, acompanhar uma fala.',
    exemplo:'nucleo.gesto("concordar")',
    quadros:[
      {t:0, o:{}},
      {t:0.32, o:{head:[13,0,0], neck:[7,0,0], chest:[2.5,0,0]}},
      {t:0.58, o:{head:[-3,0,0], neck:[0,0,0]}},
      {t:0.86, o:{head:[12,0,0], neck:[6,0,0], chest:[2.5,0,0]}},
      {t:1.12, o:{head:[-2,0,0], neck:[1,0,0]}},
      {t:1.5, o:{}}
    ]
  },

  negar: {
    nome:'Negar (não)', tipo:'gesto', loop:false, duracao:1.6, categoria:'comunicação',
    descricao:'Ela balança a cabeça de um lado para o outro, duas vezes.',
    quandoUsar:'Responder "não", discordar de leve.',
    exemplo:'nucleo.gesto("negar")',
    quadros:[
      {t:0, o:{}},
      {t:0.28, o:{head:[-2,18,0], neck:[1,8,0]}},
      {t:0.62, o:{head:[-2,-18,0], neck:[1,-8,0]}},
      {t:0.95, o:{head:[-2,13,0], neck:[1,6,0]}},
      {t:1.25, o:{head:[-2,-10,0], neck:[1,-5,0]}},
      {t:1.6, o:{}}
    ]
  },

  apontar: {
    nome:'Apontar', tipo:'gesto', loop:false, duracao:2.2, categoria:'comunicação',
    descricao:'Estende o braço direito à frente com o indicador apontando e os outros dedos fechados; segura a pose por um momento.',
    quandoUsar:'Indicar um objeto ou lugar, chamar atenção para algo.',
    exemplo:'nucleo.gesto("apontar")',
    quadros:[
      {t:0, o:{}},
      {t:0.4, o:Object.assign({rightUpperArm:[-74,0,62], rightLowerArm:[-6,0,0], rightHand:[-4,0,0], chest:[1,-6,0], head:[-1,-4,0]}, dedos('right', 0.95, true))},
      {t:1.5, o:Object.assign({rightUpperArm:[-74,0,62], rightLowerArm:[-6,0,0], rightHand:[-4,0,0], chest:[1,-6,0], head:[-1,-4,0]}, dedos('right', 0.95, true))},
      {t:2.2, o:{}}
    ]
  },

  pensar: {
    nome:'Pensar', tipo:'gesto', loop:false, duracao:3.0, categoria:'expressão',
    descricao:'Ela leva a mão direita ao queixo, inclina a cabeça para o lado e olha para cima, como se estivesse pensando.',
    quandoUsar:'Reação a uma pergunta difícil, pausa antes de responder.',
    exemplo:'nucleo.gesto("pensar")',
    quadros:[
      {t:0, o:{}},
      {t:0.5, o:Object.assign({rightUpperArm:[-42,0,50], rightLowerArm:[-128,0,12], rightHand:[0,0,-18], leftUpperArm:[-10,0,-66], leftLowerArm:[-48,0,0], head:[4,-5,7], neck:[2,-2,3], chest:[1,-3,0]}, dedos('right', 0.75, true)), raiz:[0,0,0]},
      {t:2.4, o:Object.assign({rightUpperArm:[-43,0,50], rightLowerArm:[-129,0,12], rightHand:[0,0,-18], leftUpperArm:[-10,0,-66], leftLowerArm:[-48,0,0], head:[3,-6,8], neck:[2,-2,3], chest:[1,-3,0]}, dedos('right', 0.75, true))},
      {t:3.0, o:{}}
    ]
  },

  rir: {
    nome:'Rir', tipo:'gesto', loop:false, duracao:2.4, categoria:'expressão', emocao:'feliz',
    descricao:'Ela ri com o corpo: ombros e tronco balançam, cabeça joga para trás e a mão direita sobe perto do rosto. Expressão feliz enquanto dura.',
    quandoUsar:'Piada, alegria, comemoração.',
    exemplo:'nucleo.gesto("rir")',
    quadros:[
      {t:0, o:{}},
      {t:0.25, o:Object.assign({spine:[-2,0,0], chest:[-3,0,0], head:[-9,2,3], neck:[-4,0,0], rightUpperArm:[-38,0,58], rightLowerArm:[-112,0,0], leftUpperArm:[-6,0,-68], leftLowerArm:[-34,0,0]}, dedos('right', 0.5)), raiz:[0,0.006,0]},
      {t:0.48, o:Object.assign({spine:[2,0,0], chest:[2,0,0], head:[-3,-2,-2], neck:[0,0,0], rightUpperArm:[-36,0,58], rightLowerArm:[-108,0,0], leftUpperArm:[-6,0,-68], leftLowerArm:[-32,0,0]}, dedos('right', 0.5)), raiz:[0,-0.004,0]},
      {t:0.72, o:Object.assign({spine:[-2,0,0], chest:[-3,0,0], head:[-9,2,3], neck:[-4,0,0], rightUpperArm:[-38,0,58], rightLowerArm:[-112,0,0], leftUpperArm:[-6,0,-68], leftLowerArm:[-34,0,0]}, dedos('right', 0.5)), raiz:[0,0.006,0]},
      {t:0.98, o:Object.assign({spine:[1.5,0,0], chest:[1.5,0,0], head:[-2,-1,-1], rightUpperArm:[-30,0,60], rightLowerArm:[-84,0,0]}, dedos('right', 0.4)), raiz:[0,0,0]},
      {t:1.5, o:{rightUpperArm:[-20,0,68], rightLowerArm:[-38,0,0], head:[-2,0,0]}},
      {t:2.4, o:{}}
    ]
  },

  surpresa: {
    nome:'Surpresa', tipo:'gesto', loop:false, duracao:1.8, categoria:'expressão', emocao:'surpresa',
    descricao:'Ela dá um pequeno pulinho, abre os braços na altura da cintura, joga a cabeça para trás e arregala os olhos e a boca.',
    quandoUsar:'Susto, novidade, algo inesperado.',
    exemplo:'nucleo.gesto("surpresa")',
    quadros:[
      {t:0, o:{}},
      {t:0.18, o:Object.assign({spine:[-4,0,0], chest:[-3,0,0], head:[-8,0,0], neck:[-3,0,0], leftUpperArm:[-16,0,-44], rightUpperArm:[-16,0,44], leftLowerArm:[-52,0,0], rightLowerArm:[-52,0,0]}, dedos('left', 0.02), dedos('right', 0.02)), raiz:[0,0.02,0]},
      {t:0.42, o:Object.assign({spine:[-2,0,0], chest:[-1,0,0], head:[-5,0,0], leftUpperArm:[-14,0,-52], rightUpperArm:[-14,0,52], leftLowerArm:[-44,0,0], rightLowerArm:[-44,0,0]}, dedos('left', 0.05), dedos('right', 0.05)), raiz:[0,0,0]},
      {t:1.25, o:Object.assign({spine:[-1,0,0], head:[-4,0,0], leftUpperArm:[-12,0,-56], rightUpperArm:[-12,0,56], leftLowerArm:[-38,0,0], rightLowerArm:[-38,0,0]}, dedos('left', 0.1), dedos('right', 0.1))},
      {t:1.8, o:{}}
    ]
  },

  espreguicar: {
    nome:'Espreguiçar', tipo:'gesto', loop:false, duracao:3.4, categoria:'expressão',
    descricao:'Ela levanta os dois braços bem acima da cabeça, estica o tronco para trás, fecha os olhos e solta o corpo devagar.',
    quandoUsar:'Cansada, acordando, pausa entre tarefas.',
    exemplo:'nucleo.gesto("espreguicar")',
    quadros:[
      {t:0, o:{}},
      {t:0.7, o:Object.assign({leftUpperArm:[8,0,72], rightUpperArm:[8,0,-72], leftLowerArm:[-18,0,0], rightLowerArm:[-18,0,0], spine:[-3,0,0], chest:[-5,0,0], head:[-6,0,0], neck:[-3,0,0]}, dedos('left', 0.15), dedos('right', 0.15)), raiz:[0,0.012,0]},
      {t:1.4, o:Object.assign({leftUpperArm:[10,0,78], rightUpperArm:[10,0,-78], leftLowerArm:[-10,0,0], rightLowerArm:[-10,0,0], spine:[-4,0,0], chest:[-6,0,0], head:[-8,0,0], neck:[-4,0,0]}, dedos('left', 0.1), dedos('right', 0.1)), raiz:[0,0.018,0]},
      {t:2.2, o:Object.assign({leftUpperArm:[6,0,64], rightUpperArm:[6,0,-64], leftLowerArm:[-22,0,0], rightLowerArm:[-22,0,0], spine:[-2,0,0], chest:[-2,0,0], head:[-2,0,0]}, dedos('left', 0.2), dedos('right', 0.2)), raiz:[0,0.006,0]},
      {t:3.4, o:{}}
    ]
  },

  encolher_ombros: {
    nome:'Encolher os ombros', tipo:'gesto', loop:false, duracao:1.8, categoria:'comunicação',
    descricao:'Ela sobe os dois ombros, abre as mãos para cima e inclina a cabeça, como quem diz "sei lá".',
    quandoUsar:'Dúvida, indiferença, "não sei".',
    exemplo:'nucleo.gesto("encolher_ombros")',
    quadros:[
      {t:0, o:{}},
      {t:0.45, o:Object.assign({leftShoulder:[0,0,12], rightShoulder:[0,0,-12], leftUpperArm:[-6,0,-58], rightUpperArm:[-6,0,58], leftLowerArm:[-72,0,0], rightLowerArm:[-72,0,0], head:[0,0,8], chest:[1,0,0]}, dedos('left', 0.15), dedos('right', 0.15))},
      {t:1.25, o:Object.assign({leftShoulder:[0,0,12], rightShoulder:[0,0,-12], leftUpperArm:[-6,0,-58], rightUpperArm:[-6,0,58], leftLowerArm:[-72,0,0], rightLowerArm:[-72,0,0], head:[0,0,8], chest:[1,0,0]}, dedos('left', 0.15), dedos('right', 0.15))},
      {t:1.8, o:{}}
    ]
  },

  dancar: {
    nome:'Dançar', tipo:'gesto', loop:true, duracao:4.0, categoria:'festa',
    descricao:'Ela dança no lugar: quadril e tronco balançam de um lado para o outro, os braços sobem alternados e a cabeça acompanha o ritmo.',
    quandoUsar:'Comemoração, música, pedido de dança. Fica em loop até pararGesto() ou outro gesto.',
    exemplo:'nucleo.gesto("dancar") // loop até nucleo.pararGesto()',
    quadros:[
      {t:0, o:{spine:[0,0,5], chest:[0,0,3], head:[-2,-6,-4], leftUpperArm:[-28,0,-20], leftLowerArm:[-78,0,0], rightUpperArm:[-10,0,58], rightLowerArm:[-62,0,0]}, raiz:[0,-0.01,0]},
      {t:0.5, o:{spine:[0,0,0], chest:[0,0,0], head:[-2,0,0], leftUpperArm:[-40,0,-46], leftLowerArm:[-86,0,0], rightUpperArm:[-40,0,46], rightLowerArm:[-86,0,0]}, raiz:[0,0.012,0]},
      {t:1.0, o:{spine:[0,0,-5], chest:[0,0,-3], head:[-2,6,4], leftUpperArm:[-10,0,-58], leftLowerArm:[-62,0,0], rightUpperArm:[-28,0,20], rightLowerArm:[-78,0,0]}, raiz:[0,-0.01,0]},
      {t:1.5, o:{spine:[0,0,0], chest:[0,0,0], head:[-2,0,0], leftUpperArm:[-40,0,-46], leftLowerArm:[-86,0,0], rightUpperArm:[-40,0,46], rightLowerArm:[-86,0,0]}, raiz:[0,0.012,0]},
      {t:2.0, o:{spine:[0,0,5], chest:[0,0,3], head:[-2,-6,-4], leftUpperArm:[-28,0,-20], leftLowerArm:[-78,0,0], rightUpperArm:[-10,0,58], rightLowerArm:[-62,0,0]}, raiz:[0,-0.01,0]},
      {t:2.5, o:{spine:[0,0,0], chest:[0,0,0], head:[-2,0,0], leftUpperArm:[-40,0,-46], leftLowerArm:[-86,0,0], rightUpperArm:[-40,0,46], rightLowerArm:[-86,0,0]}, raiz:[0,0.012,0]},
      {t:3.0, o:{spine:[0,0,-5], chest:[0,0,-3], head:[-2,6,4], leftUpperArm:[-10,0,-58], leftLowerArm:[-62,0,0], rightUpperArm:[-28,0,20], rightLowerArm:[-78,0,0]}, raiz:[0,-0.01,0]},
      {t:3.5, o:{spine:[0,0,0], chest:[0,0,0], head:[-2,0,0], leftUpperArm:[-40,0,-46], leftLowerArm:[-86,0,0], rightUpperArm:[-40,0,46], rightLowerArm:[-86,0,0]}, raiz:[0,0.012,0]},
      {t:4.0, o:{spine:[0,0,5], chest:[0,0,3], head:[-2,-6,-4], leftUpperArm:[-28,0,-20], leftLowerArm:[-78,0,0], rightUpperArm:[-10,0,58], rightLowerArm:[-62,0,0]}, raiz:[0,-0.01,0]}
    ]
  },

  tirar_foto: {
    nome:'Tirar foto', tipo:'gesto', loop:false, duracao:2.4, categoria:'câmera', evento:'foto', exigeCamera:true,
    descricao:'Com a câmera na mão, ela levanta a câmera até o rosto, enquadra, dispara o flash (evento "foto" em 1,05 s) e volta a baixar a câmera.',
    quandoUsar:'tirarFoto() ou fotografarCanto(). O app escuta o evento "foto" para piscar a tela e salvar a imagem.',
    exemplo:'nucleo.tirarFoto()',
    quadros:[
      {t:0, o:bracosCameraPose()},
      {t:0.42, o:Object.assign({rightUpperArm:[-82,0,58], rightLowerArm:[-116,0,0], rightHand:[-6,0,8], leftUpperArm:[-78,0,-56], leftLowerArm:[-116,0,0], leftHand:[-6,0,-8], head:[3,0,0], neck:[2,0,0], chest:[1.5,0,0]})},
      {t:0.9, o:Object.assign({rightUpperArm:[-82,0,58], rightLowerArm:[-116,0,0], rightHand:[-6,0,8], leftUpperArm:[-78,0,-56], leftLowerArm:[-116,0,0], leftHand:[-6,0,-8], head:[3,0,0], neck:[2,0,0], chest:[1.5,0,0]})},
      {t:1.05, o:Object.assign({rightUpperArm:[-84,0,58], rightLowerArm:[-117,0,0], rightHand:[-6,0,8], leftUpperArm:[-80,0,-56], leftLowerArm:[-117,0,0], leftHand:[-6,0,-8], head:[1.5,0,0], neck:[1,0,0], chest:[0.5,0,0]}), evento:'foto'},
      {t:1.55, o:Object.assign({rightUpperArm:[-82,0,58], rightLowerArm:[-116,0,0], rightHand:[-6,0,8], leftUpperArm:[-78,0,-56], leftLowerArm:[-116,0,0], leftHand:[-6,0,-8], head:[3,0,0], neck:[2,0,0], chest:[1.5,0,0]})},
      {t:2.0, o:bracosCameraPose()},
      {t:2.4, o:bracosCameraPose()}
    ]
  },

  /* ---------- VISÃO, CAMA E SONO (v2) ---------- */

  pegar_visao: {
    nome:'Pegar a visão (de quem olha o quarto)', tipo:'corpo', loop:false, duracao:1.5, categoria:'visão', fim:'segurando_visao',
    descricao:'Ela estende as duas mãos à frente, na altura do peito, como quem pega a câmera de quem está do outro lado olhando o quarto, e passa a segurá-la diante de si.',
    quandoUsar:'pegarVisao() e visaoParaCama(). No quadro 0,85 s o evento "pegarVisao" avisa que a visão passou para a mão dela.',
    exemplo:'nucleo.visaoParaCama()',
    quadros:[
      {t:0, o:{}},
      {t:0.45, o:Object.assign({spine:[8,0,0], chest:[5,0,0], head:[4,0,0], leftUpperArm:[-46,0,-58], leftLowerArm:[-62,0,0], rightUpperArm:[-44,0,60], rightLowerArm:[-62,0,0]}, dedos('left', 0.55), dedos('right', 0.55)), raiz:[0,-0.02,0]},
      {t:0.85, o:bracosCameraPose(), evento:'pegarVisao'},
      {t:1.5, o:bracosCameraPose()}
    ]
  },

  segurando_visao: {
    nome:'Segurando a visão', tipo:'corpo', loop:true, duracao:3, categoria:'visão',
    descricao:'De pé, com as duas mãos estendidas à frente segurando a visão de quem olha o quarto, respirando de leve — o rosto bem perto de quem assiste.',
    quandoUsar:'Estado automático depois de pegarVisao(); é a base enquanto ela carrega a visão pela casa.',
    exemplo:'nucleo.pegarVisao()',
    quadros:[
      {t:0, o:bracosCameraPose()},
      {t:1.5, o:Object.assign({}, bracosCameraPose(), {chest:[2.2,0,0], spine:[1.4,0,0.3], head:[-1.2,0.8,0.4]}), raiz:[0,0.004,0]},
      {t:3, o:bracosCameraPose()}
    ]
  },

  visao_cama: {
    nome:'Na cama com a visão (pertinho)', tipo:'corpo', loop:true, duracao:5, categoria:'visão',
    descricao:'Deitada de barriga para cima na cama, o braço direito erguido segurando a visão acima do rosto — quem olha vê o rosto dela bem de perto, os olhos, o cabelo contra o travesseiro. O outro braço descansa na cama.',
    quandoUsar:'visaoParaCama(), depois que ela pega a visão e caminha até a cama.',
    exemplo:'nucleo.visaoParaCama()',
    quadros:[
      {t:0, o:poseVisaoCama(), raiz:[0,-0.30,-1.10]},
      {t:2.5, o:Object.assign({}, poseVisaoCama(), {chest:[2.4,0,0], head:[-5,1.5,0.8], rightUpperArm:[4,76,-10]}), raiz:[0,-0.296,-1.10]},
      {t:5, o:poseVisaoCama(), raiz:[0,-0.30,-1.10]}
    ]
  },

  deitar: {
    nome:'Deitar na cama', tipo:'corpo', loop:false, duracao:1.7, categoria:'cama', fim:'dormindo',
    descricao:'Sentada na beirada, ela gira o corpo, encosta a cabeça no travesseiro e se deita de barriga para cima, ajeitando os braços ao lado do corpo.',
    quandoUsar:'dormirNaCama(), depois de sentar().',
    exemplo:'nucleo.dormirNaCama()',
    quadros:[
      {t:0, o:poseSentada(), raiz:[0,-0.40,0]},
      {t:0.7, o:Object.assign({}, poseSentada(), {hips:[-52,0,0], spine:[6,0,0], chest:[3,0,0], head:[-6,0,0], leftUpperLeg:[-62,0,-2], leftLowerLeg:[52,0,0], rightUpperLeg:[-62,0,2], rightLowerLeg:[52,0,0]}), raiz:[0,-0.36,-0.45]},
      {t:1.25, o:Object.assign({}, poseDormindo(), {hips:[-86,0,0], head:[-6,0,0]}), raiz:[0,-0.31,-0.95]},
      {t:1.7, o:poseDormindo(), raiz:[0,-0.30,-1.10]}
    ]
  },

  dormindo: {
    nome:'Dormindo', tipo:'corpo', loop:true, duracao:6, categoria:'cama',
    descricao:'Deitada de barriga para cima na cama, olhos fechados, braços relaxados ao lado do corpo, respirando devagar — o peito sobe e desce em silêncio.',
    quandoUsar:'dormirNaCama() depois de deitar(); acordar() para sair. Combine com nucleo.emocao("dormindo").',
    exemplo:'nucleo.dormirNaCama()',
    quadros:[
      {t:0, o:poseDormindo(), raiz:[0,-0.30,-1.10]},
      {t:3, o:Object.assign({}, poseDormindo(), {chest:[2.6,0,0], spine:[1.6,0,0], head:[-1.2,0,0]}), raiz:[0,-0.296,-1.10]},
      {t:6, o:poseDormindo(), raiz:[0,-0.30,-1.10]}
    ]
  },

  acordar: {
    nome:'Acordar e sentar', tipo:'corpo', loop:false, duracao:1.5, categoria:'cama', fim:'sentada',
    descricao:'Ela abre os olhos, apoia os cotovelos, levanta o tronco e senta na beirada da cama, de volta ao lugar de onde dormiu.',
    quandoUsar:'acordar() ou automaticamente antes de qualquer irPara/levantar.',
    exemplo:'nucleo.acordar()',
    quadros:[
      {t:0, o:poseDormindo(), raiz:[0,-0.30,-1.10]},
      {t:0.6, o:Object.assign({}, poseSentada(), {hips:[-58,0,0], spine:[10,0,0], head:[-4,0,0]}), raiz:[0,-0.34,-0.55]},
      {t:1.5, o:poseSentada(), raiz:[0,-0.40,0]}
    ]
  },

  soltar_visao: {
    nome:'Soltar a visão', tipo:'corpo', loop:false, duracao:1.4, categoria:'visão', fim:'idle',
    descricao:'Ela estende as mãos à frente e devolve a visão para quem estava olhando o quarto.',
    quandoUsar:'soltarVisao(). No quadro 0,65 s o evento "soltarVisao" devolve a câmera.',
    exemplo:'nucleo.soltarVisao()',
    quadros:[
      {t:0, o:bracosCameraPose()},
      {t:0.65, o:Object.assign({spine:[6,0,0], chest:[3,0,0], head:[3,0,0], leftUpperArm:[-52,0,-56], leftLowerArm:[-58,0,0], rightUpperArm:[-50,0,58], rightLowerArm:[-58,0,0]}, dedos('left', 0.8), dedos('right', 0.8)), evento:'soltarVisao'},
      {t:1.4, o:{}}
    ]
  }
};

/* ============================ NÚCLEO ============================ */
function NucleoAnimacao(opcoes){
  opcoes = opcoes || {};
  this.THREE = opcoes.THREE || global.THREE;
  this.vrm = opcoes.vrm || null;
  this.camera = opcoes.camera || null;
  this.lugares = Object.assign({}, opcoes.lugares || {});
  this.velocidade = 1;
  this.relogio = 0;
  this.clipes = {};
  this._prepararClipes();
  this.ouvintes = {};
  this.emocaoBase = 'neutra';
  this.emocaoAtual = 'neutra';
  this.gestoAtual = null;
  this.baseId = null; this.baseT = 0; this._baseMisturaDe = null; this._baseMisturaT = 1; this._poseBaseAnterior = null;
  this.movimento = null;
  this.falaRestante = 0; this.falaT = 0; this.bocaExterna = null;
  this.piscarProx = 2.2 + Math.random() * 2.5; this.piscarT = -1;
  this.olharAlvo = null; this.olharCameraLigado = !!opcoes.olharCamera;
  this.cameraProp = null; this.cameraNaMao = false; this.cameraCasa = null; this.cameraLocal = null;
  this._ultimoGestoPedido = null;
  this._v = new this.THREE.Vector3(); this._v2 = new this.THREE.Vector3(); this._q = new this.THREE.Quaternion(); this._e = new this.THREE.Euler();
  this._qInv = new this.THREE.Quaternion();
  if (this.vrm) this._ligarVrm(this.vrm);
  if (this.vrm && opcoes.posicaoInicial) { this.vrm.scene.position.set(opcoes.posicaoInicial.x || 0, 0, opcoes.posicaoInicial.z || 0); if (opcoes.posicaoInicial.rot != null) this.vrm.scene.rotation.y = opcoes.posicaoInicial.rot; }
  this._definirBase('idle', true);
  this._aplicarRosto(0);
}

/* Constructor sem `new` também funciona. */
function criar(opcoes){
  var n = Object.create(NucleoAnimacao.prototype);
  NucleoAnimacao.call(n, opcoes);
  return n;
}

NucleoAnimacao.prototype._prepararClipes = function(){
  for (var id in CLIPES){
    var d = CLIPES[id], qs = [];
    for (var i = 0; i < d.quadros.length; i++){
      var q = d.quadros[i];
      qs.push({ t:q.t, pose:p(q.o || {}), raiz:(q.raiz || [0,0,0]).slice(), evento:q.evento || null });
    }
    this.clipes[id] = { id:id, def:d, quadros:qs };
  }
};

NucleoAnimacao.prototype._ligarVrm = function(vrm){
  var self = this, T = this.THREE;
  this.bones = {};
  this.nomesOssos = [];
  var lista = Object.keys(REPOUSO);
  lista.push('leftEye', 'rightEye');
  ['left','right'].forEach(function(lado){
    ['ThumbMetacarpal','ThumbProximal','ThumbDistal','IndexProximal','IndexIntermediate','IndexDistal',
     'MiddleProximal','MiddleIntermediate','MiddleDistal','RingProximal','RingIntermediate','RingDistal',
     'LittleProximal','LittleIntermediate','LittleDistal'].forEach(function(f){ lista.push(lado + f); });
  });
  lista.forEach(function(n){
    var node = vrm.humanoid && vrm.humanoid.getNormalizedBoneNode(n);
    if (node){ self.bones[n] = node; self.nomesOssos.push(n); }
  });
  this.hips = this.bones.hips || null;
  this.hipsBase = this.hips ? this.hips.position.clone() : new T.Vector3();
  this.rawHead = vrm.humanoid.getRawBoneNode('head');
  this.rawCameraMaos = { right: vrm.humanoid.getRawBoneNode('rightHand'), left: vrm.humanoid.getRawBoneNode('leftHand') };
  this.rosto = { olhos:[], sobrancelhas:[], boca:null, blush:[] };
  var olhoE = vrm.scene.getObjectByName('Noa_OlhoE'), olhoD = vrm.scene.getObjectByName('Noa_OlhoD');
  if (olhoE) this.rosto.olhos.push({ node:olhoE, base:olhoE.scale.clone() });
  if (olhoD) this.rosto.olhos.push({ node:olhoD, base:olhoD.scale.clone() });
  var sE = vrm.scene.getObjectByName('Noa_SobrancelhaE'), sD = vrm.scene.getObjectByName('Noa_SobrancelhaD');
  if (sE) this.rosto.sobrancelhas.push({ node:sE, basePos:sE.position.clone(), baseRot:sE.rotation.clone(), lado:1 });
  if (sD) this.rosto.sobrancelhas.push({ node:sD, basePos:sD.position.clone(), baseRot:sD.rotation.clone(), lado:-1 });
  var boca = vrm.scene.getObjectByName('Noa_Boca');
  if (boca) this.rosto.boca = { node:boca, base:boca.scale.clone(), basePos:boca.position.clone() };
  vrm.scene.traverse(function(o){
    if (o.isMesh && o.material && o.material.name === 'blush'){ self.rosto.blush.push(o.material); }
  });
  this.temRostoNoa = !!(this.rosto.boca && this.rosto.olhos.length);
};

NucleoAnimacao.prototype.ao = function(evento, fn){
  if (!this.ouvintes[evento]) this.ouvintes[evento] = [];
  this.ouvintes[evento].push(fn);
  return this;
};
NucleoAnimacao.prototype.emitir = function(evento, dados){
  var l = this.ouvintes[evento] || [];
  for (var i = 0; i < l.length; i++){ try { l[i](dados); } catch(e){ setTimeout(function(){ throw e; }, 0); } }
};

NucleoAnimacao.prototype._marcas = function(clipId){
  var c = this.clipes[clipId]; if (!c) return [];
  var r = [];
  for (var i = 0; i < c.quadros.length; i++) if (c.quadros[i].evento) r.push({ t:c.quadros[i].t, evento:c.quadros[i].evento });
  return r;
};

NucleoAnimacao.prototype._amostrar = function(clipId, t){
  var c = this.clipes[clipId];
  if (!c) return { pose:p({}), raiz:[0,0,0] };
  var qs = c.quadros, dur = c.def.duracao;
  if (c.def.loop && t >= dur) t = t % dur;
  if (t <= qs[0].t) t = qs[0].t;
  var i = 0;
  while (i < qs.length - 2 && t > qs[i + 1].t) i++;
  var a = qs[i], b = qs[i + 1];
  if (!b) return { pose:a.pose, raiz:a.raiz };
  var span = b.t - a.t, k = span > 0 ? (t - a.t) / span : 0;
  if (k < 0) k = 0; if (k > 1) k = 1;
  var u = k * k * (3 - 2 * k);
  var pose = {}, raiz = [0,0,0], n;
  for (n in a.pose){
    var pa = a.pose[n], pb = b.pose[n] || pa;
    pose[n] = [pa[0] + (pb[0] - pa[0]) * u, pa[1] + (pb[1] - pa[1]) * u, pa[2] + (pb[2] - pa[2]) * u];
  }
  for (var j = 0; j < 3; j++) raiz[j] = a.raiz[j] + (b.raiz[j] - a.raiz[j]) * u;
  return { pose:pose, raiz:raiz };
};

NucleoAnimacao.prototype._definirBase = function(id, instantaneo){
  if (!this.clipes[id]) return false;
  if (this.baseId === id && !instantaneo) return true;
  this._baseMisturaT = instantaneo ? 1 : 0;
  this.baseId = id; this.baseT = 0;
  return true;
};

/* ---------------- API pública de clipes ---------------- */
NucleoAnimacao.prototype.tocar = function(id){
  var c = this.clipes[id];
  if (!c) return Promise.reject(new Error('Animação desconhecida: ' + id));
  if (c.def.tipo === 'gesto') return this.gesto(id);
  if (this.gestoAtual) this.pararGesto();
  var self = this;
  return new Promise(function(resolve){
    self._definirBase(id);
    self._fimBase = { id:id, resolve:resolve };
    if (c.def.loop) { /* loops ficam até outra chamada; resolve só quando trocar */ self._fimBase = null; resolve(); }
  });
};

NucleoAnimacao.prototype.gesto = function(id){
  var c = this.clipes[id];
  if (!c) return Promise.reject(new Error('Gesto desconhecido: ' + id));
  if (c.def.tipo !== 'gesto') { this.tocar(id); return Promise.resolve(); }
  var self = this;
  if (this.gestoAtual && this.gestoAtual.resolve) { var antigo = this.gestoAtual; this.gestoAtual = null; try { antigo.resolve({ interrompido:true }); } catch(e){} }
  return new Promise(function(resolve){
    self.gestoAtual = { id:id, t:0, dur:c.def.duracao, loop:!!c.def.loop, resolve:resolve, _marcas:null };
  });
};

NucleoAnimacao.prototype.pararGesto = function(){
  if (this.gestoAtual){
    var g = this.gestoAtual; this.gestoAtual = null;
    if (g.resolve) g.resolve({ interrompido:true });
  }
};

NucleoAnimacao.prototype.parar = function(){
  this.movimento = null;
  this.pararGesto();
  if (this.baseId !== 'sentada' && this.baseId !== 'dormindo' && this.baseId !== 'deitar' && this.baseId !== 'visao_cama') this._definirBase(this.cameraNaMao ? 'segurar_camera' : (this.visaoNaMao ? 'segurando_visao' : 'idle'));
};

/* ---------------- locomoção ---------------- */
NucleoAnimacao.prototype.irPara = function(destino, opcoes){
  opcoes = opcoes || {};
  var alvo = (typeof destino === 'string') ? this.lugares[destino] : destino;
  if (!alvo) return Promise.reject(new Error('Lugar desconhecido: ' + destino));
  var self = this;
  if (this.gestoAtual) this.pararGesto();
  function iniciar(){
    return new Promise(function(resolve){
      self.movimento = {
        x:alvo.x, z:alvo.z, rot:(alvo.rot != null ? alvo.rot : null),
        velocidade:opcoes.velocidade || (opcoes.correndo ? 2.1 : 1.05),
        correndo:!!opcoes.correndo, resolve:resolve, nome:(alvo.nome || destino)
      };
      var base = opcoes.correndo ? 'correr' : (self.cameraNaMao ? 'andar_camera' : (self.visaoNaMao ? 'andar_camera' : 'andar'));
      self._definirBase(base);
    });
  }
  if (this.baseId === 'sentada' || this.baseId === 'sentar' || this.baseId === 'dormindo' || this.baseId === 'deitar' || this.baseId === 'visao_cama' || this.baseId === 'acordar'){
    return this._levantarSePreciso().then(iniciar);
  }
  return iniciar();
};

NucleoAnimacao.prototype._levantarSePreciso = function(){
  var self = this, b = this.baseId;
  if (b === 'sentada') return this.tocar('levantar');
  if (b === 'sentar') return new Promise(function(res){ setTimeout(function(){ res(self.tocar('levantar')); }, 1100); });
  if (b === 'dormindo' || b === 'deitar' || b === 'visao_cama' || b === 'acordar'){
    return this.tocar('acordar').then(function(){ return self.tocar('levantar'); });
  }
  return Promise.resolve();
};

NucleoAnimacao.prototype.andarAte = function(x, z, opcoes){ return this.irPara({x:x, z:z}, opcoes); };

NucleoAnimacao.prototype.definirLugares = function(lugares){ this.lugares = Object.assign({}, this.lugares, lugares || {}); };

NucleoAnimacao.prototype.posicao = function(){
  if (!this.vrm) return {x:0, z:0, rot:0};
  return { x:this.vrm.scene.position.x, z:this.vrm.scene.position.z, rot:this.vrm.scene.rotation.y };
};

/* ---------------- câmera na mão ---------------- */
NucleoAnimacao.prototype.definirCamera = function(prop, local){
  var T = this.THREE;
  this.cameraProp = prop || null;
  if (!prop) return;
  this.cameraCasa = { pai:prop.parent, pos:prop.position.clone(), quat:prop.quaternion.clone(), escala:prop.scale.clone() };
  local = local || {};
  this.cameraLocal = {
    pos: new T.Vector3(local.pos ? local.pos[0] : 0, local.pos ? local.pos[1] : -0.09, local.pos ? local.pos[2] : 0.02),
    rot: new T.Euler(local.rot ? local.rot[0] : 0, local.rot ? local.rot[1] : 0, local.rot ? local.rot[2] : 0, 'XYZ')
  };
  this._cameraCasaAtual = { pos:prop.position.clone(), quat:prop.quaternion.clone(), escala:prop.scale.clone() };
};

NucleoAnimacao.prototype._anexarCamera = function(){
  if (!this.cameraProp || !this.rawCameraMaos || !this.rawCameraMaos.right) return;
  var prop = this.cameraProp;
  if (!this.cameraNaMao){
    this._cameraCasaAtual = { pos:prop.position.clone(), quat:prop.quaternion.clone(), escala:prop.scale.clone() };
    this._paiCasa = prop.parent;
  }
  this.rawCameraMaos.right.add(prop);
  prop.position.copy(this.cameraLocal.pos);
  prop.quaternion.copy(this._q.setFromEuler(this.cameraLocal.rot));
  this.cameraNaMao = true;
};

NucleoAnimacao.prototype._soltarCamera = function(){
  if (!this.cameraProp || !this.cameraNaMao) return;
  var prop = this.cameraProp;
  var casa = this._paiCasa || (this.cameraCasa && this.cameraCasa.pai) || this.vrm.scene.parent;
  if (casa && casa.add) casa.add(prop);
  var c = this._cameraCasaAtual || this.cameraCasa;
  if (c){ prop.position.copy(c.pos); prop.quaternion.copy(c.quat); prop.scale.copy(c.escala); }
  this.cameraNaMao = false;
};

NucleoAnimacao.prototype.pegarCamera = function(){
  var self = this;
  if (this.cameraNaMao) return Promise.resolve();
  if (this.visaoNaMao) return this.soltarVisao().then(function(){ return self.pegarCamera(); });
  if (this.baseId === 'sentada' || this.baseId === 'sentar') return this.tocar('levantar').then(function(){ return self.pegarCamera(); });
  if (this.lugares.mesa && !this._perto('mesa', 0.25)){
    return this.irPara('mesa').then(function(){ return self.tocar('pegar_camera'); });
  }
  return this.tocar('pegar_camera');
};

NucleoAnimacao.prototype._perto = function(nomeLugar, dist){
  var l = this.lugares[nomeLugar]; if (!l || !this.vrm) return false;
  var dx = this.vrm.scene.position.x - l.x, dz = this.vrm.scene.position.z - l.z;
  return Math.sqrt(dx * dx + dz * dz) <= (dist || 0.3);
};

NucleoAnimacao.prototype.guardarCamera = function(){
  var self = this;
  if (!this.cameraNaMao && this.baseId !== 'pegar_camera') return Promise.resolve();
  function guardar(){ return self.tocar('guardar_camera'); }
  if (this.lugares.mesa && !this._perto('mesa', 0.25)) return this.irPara('mesa').then(guardar);
  return guardar();
};

NucleoAnimacao.prototype.tirarFoto = function(){
  var self = this;
  if (!this.cameraNaMao){
    return this.pegarCamera().then(function(){ return self.gesto('tirar_foto'); });
  }
  return this.gesto('tirar_foto');
};

NucleoAnimacao.prototype.fotografarCanto = function(lugar){
  var self = this;
  lugar = lugar || 'canto_janela';
  return this.pegarCamera()
    .then(function(){ return self.irPara(lugar); })
    .then(function(){ return self.gesto('tirar_foto'); });
};

/* ---------------- a visão (a câmera de quem olha o quarto) ---------------- */
NucleoAnimacao.prototype.pegarVisao = function(){
  var self = this;
  if (this.visaoNaMao) return Promise.resolve();
  var base;
  if (this.baseId === 'sentada' || this.baseId === 'sentar' || this.baseId === 'dormindo' || this.baseId === 'deitar' || this.baseId === 'visao_cama' || this.baseId === 'acordar') base = this._levantarSePreciso();
  else if (this.cameraNaMao) base = this.guardarCamera();
  else base = Promise.resolve();
  return base.then(function(){
    if (self.lugares.ponto_visao && !self._perto('ponto_visao', 0.32)) return self.irPara('ponto_visao');
  }).then(function(){ return self.tocar('pegar_visao'); });
};

NucleoAnimacao.prototype.visaoParaCama = function(){
  var self = this;
  return this.pegarVisao().then(function(){ return self.irPara('cama_sentar'); }).then(function(){ return self.tocar('visao_cama'); });
};

NucleoAnimacao.prototype.soltarVisao = function(){
  var self = this;
  if (!this.visaoNaMao && this.baseId !== 'pegar_visao' && this.baseId !== 'segurando_visao' && this.baseId !== 'visao_cama' && this.baseId !== 'andar_camera' && this.baseId !== 'visao_cama') return Promise.resolve();
  return this._levantarSePreciso().then(function(){ return self.tocar('soltar_visao'); });
};

NucleoAnimacao.prototype.dormirNaCama = function(){
  var self = this;
  if (this.baseId === 'dormindo' || this.baseId === 'deitar') return Promise.resolve();
  function ir(){
    return (self.lugares.cama_sentar && !self._perto('cama_sentar', 0.25) ? self.irPara('cama_sentar') : Promise.resolve())
      .then(function(){ return self.tocar('sentar'); })
      .then(function(){ return self.tocar('deitar'); });
  }
  if (this.visaoNaMao) return this.soltarVisao().then(ir);
  if (this.cameraNaMao) return this.guardarCamera().then(ir);
  return this._levantarSePreciso().then(ir);
};

NucleoAnimacao.prototype.acordar = function(){
  if (this.baseId === 'dormindo' || this.baseId === 'deitar' || this.baseId === 'visao_cama') return this.tocar('acordar');
  return Promise.resolve();
};

/* ---------------- rosto, fala, emoção, olhar ---------------- */
NucleoAnimacao.prototype.emocao = function(nome){
  this.emocaoBase = nome || 'neutra';
  this.emocaoAtual = this.emocaoBase;
  return this.emocaoBase;
};

NucleoAnimacao.prototype.falar = function(segundos, emocao){
  if (emocao) this.emocao(emocao);
  this.falaRestante = Math.max(0, segundos || 2);
  this.falaT = 0;
  return this.falaRestante;
};

NucleoAnimacao.prototype.boca = function(valor){
  /* Lip-sync externo: 0 = fechada, 1 = aberta. Passe null para voltar à boca procedural. */
  this.bocaExterna = (valor == null) ? null : Math.max(0, Math.min(1, valor));
};

NucleoAnimacao.prototype.olharPara = function(alvo){
  this.olharAlvo = alvo || null;
  this.olharCameraLigado = false;
  return this;
};
NucleoAnimacao.prototype.olharCamera = function(ligado){
  this.olharCameraLigado = (ligado !== false);
  if (this.olharCameraLigado) this.olharAlvo = null;
  return this;
};

var EMOCOES = {
  neutra:   { olhoY:1.00, olhoX:1.00, bocaX:1.00, bocaY:1.00, blush:0.26, sobY:0, sobZ:0, cabeca:[0,0,0], tronco:0 },
  feliz:    { olhoY:0.82, olhoX:1.02, bocaX:1.25, bocaY:3.2, blush:0.50, sobY:0.004, sobZ:0.10, cabeca:[-2,0,0], tronco:-1 },
  triste:   { olhoY:0.86, olhoX:0.98, bocaX:0.82, bocaY:1.5, blush:0.18, sobY:-0.002, sobZ:-0.22, cabeca:[5,0,0], tronco:2 },
  surpresa: { olhoY:1.12, olhoX:1.08, bocaX:0.72, bocaY:5.5, blush:0.22, sobY:0.012, sobZ:0.05, cabeca:[-4,0,0], tronco:-2 },
  brava:    { olhoY:0.80, olhoX:1.00, bocaX:0.95, bocaY:1.3, blush:0.20, sobY:-0.004, sobZ:0.26, cabeca:[3,0,0], tronco:1 },
  pensativa:{ olhoY:0.90, olhoX:1.00, bocaX:0.75, bocaY:1.1, blush:0.24, sobY:0.002, sobZ:0.04, cabeca:[2,-4,5], tronco:0 },
  timida:   { olhoY:0.90, olhoX:1.00, bocaX:0.82, bocaY:1.3, blush:0.64, sobY:0.003, sobZ:0.08, cabeca:[4,-6,0], tronco:0 },
  dormindo: { olhoY:0.06, olhoX:1.00, bocaX:0.90, bocaY:0.9, blush:0.30, sobY:0.0, sobZ:0.02, cabeca:[0,0,0], tronco:0 }
};
NucleoAnimacao.EMOCOES = EMOCOES;

NucleoAnimacao.prototype._aplicarRosto = function(dt){
  var r = this.rosto; if (!r) return;
  var emo = this.emocaoAtual || 'neutra';
  var E = EMOCOES[emo] || EMOCOES.neutra;
  /* piscar */
  if (this.piscarT >= 0){
    this.piscarT += dt;
    if (this.piscarT > 0.16){ this.piscarT = -1; this.piscarProx = 2.0 + Math.random() * 4.0; }
  } else {
    this.piscarProx -= dt;
    if (this.piscarProx <= 0) this.piscarT = 0;
  }
  var pisca = 1;
  if (this.piscarT >= 0){ var pk = this.piscarT / 0.16; pisca = 0.12 + 0.88 * Math.abs(pk * 2 - 1); }
  if (this.emocaoAtual === 'dormindo') pisca = 0.06;
  /* boca: fala procedural ou externa */
  var abre = 0;
  if (this.bocaExterna != null) abre = this.bocaExterna;
  else if (this.falaRestante > 0){
    this.falaT += dt; this.falaRestante -= dt;
    var ft = this.falaT;
    abre = 0.5 + 0.5 * Math.sin(ft * 17.0 + Math.sin(ft * 5.3) * 1.7);
    abre = Math.max(0, Math.min(1, abre)) * (0.55 + 0.45 * Math.abs(Math.sin(ft * 3.1 + 0.6)));
  }
  for (var i = 0; i < r.olhos.length; i++){
    var o = r.olhos[i];
    o.node.scale.set(o.base.x * E.olhoX, o.base.y * E.olhoY * pisca, o.base.z);
  }
  for (var j = 0; j < r.sobrancelhas.length; j++){
    var s = r.sobrancelhas[j], lado = s.lado;
    s.node.position.set(s.basePos.x, s.basePos.y + E.sobY, s.basePos.z);
    s.node.rotation.set(s.baseRot.x, s.baseRot.y, s.baseRot.z + (lado > 0 ? -1 : 1) * E.sobZ);
  }
  if (r.boca){
    var bocaY = E.bocaY * (1 + abre * 3.2);
    r.boca.node.scale.set(r.boca.base.x * E.bocaX, r.boca.base.y * bocaY, r.boca.base.z);
    r.boca.node.position.set(r.boca.basePos.x, r.boca.basePos.y - (bocaY > 1.6 ? 0.0025 * (bocaY - 1) : 0), r.boca.basePos.z);
  }
  for (var k = 0; k < r.blush.length; k++) r.blush[k].opacity = E.blush;
  /* fallback para VRMs que não são a Noa: usa o expressionManager */
  if (!this.temRostoNoa && this.vrm && this.vrm.expressionManager){
    var mapa = { feliz:'happy', triste:'sad', surpresa:'surprised', brava:'angry', pensativa:'relaxed', timida:'relaxed', neutra:'neutral' };
    var em = this.vrm.expressionManager;
    em.setValue(mapa[emo] || 'neutral', 1);
  }
};

NucleoAnimacao.prototype._aplicarOlhar = function(pose){
  if (this.gestoAtual && this.gestoAtual.id === 'tirar_foto'){ this._olhoYaw = 0; this._olhoPitch = 0; return; }
  if (this.emocaoAtual === 'dormindo' || this.baseId === 'dormindo' || this.baseId === 'deitar'){ this._olhoYaw = 0; this._olhoPitch = 0; return; }
  var alvo = this.olharAlvo;
  if (!alvo && this.olharCameraLigado && this.camera) alvo = this.camera.position;
  this._olharYaw = 0; this._olharPitch = 0;
  if (!alvo || !this.vrm) return;
  var T = this.THREE;
  if (!this.rawHead) return;
  var hp = this.rawHead.getWorldPosition(this._v);
  var dx = alvo.x - hp.x, dy = alvo.y - hp.y, dz = alvo.z - hp.z;
  /* para o espaço local do personagem */
  var cy = Math.cos(-this.vrm.scene.rotation.y), sy = Math.sin(-this.vrm.scene.rotation.y);
  var lx = dx * cy + dz * sy, lz = -dx * sy + dz * cy;
  var yaw = Math.atan2(lx, lz) / G;            /* + = olha para a esquerda dele */
  var pitch = -Math.atan2(dy, Math.sqrt(lx * lx + lz * lz)) / G;  /* + = olha para baixo */
  yaw = Math.max(-62, Math.min(62, yaw));
  pitch = Math.max(-28, Math.min(26, pitch));
  this._olharYaw = yaw; this._olharPitch = pitch;
  pose.neck[1] += yaw * 0.34; pose.neck[0] += pitch * 0.30;
  pose.head[1] += yaw * 0.50; pose.head[0] += pitch * 0.52;
  this._olhoYaw = yaw * 0.12; this._olhoPitch = pitch * 0.14;
};

NucleoAnimacao.prototype._aplicarPose = function(pose, raiz, dt){
  var T = this.THREE, b = this.bones;
  if (!b) return;
  var q = this._q, e = this._e;
  for (var nome in pose){
    var node = b[nome]; if (!node) continue;
    var r = pose[nome];
    e.set(r[0] * G, r[1] * G, r[2] * G, 'XYZ');
    q.setFromEuler(e);
    node.quaternion.copy(q);
  }
  /* olhos */
  var olhoE = b.leftEye, olhoD = b.rightEye;
  if (olhoE || olhoD){
    var oy = (this._olhoYaw || 0) * G, op = (this._olhoPitch || 0) * G;
    e.set(op, oy, 0, 'XYZ'); q.setFromEuler(e);
    if (olhoE) olhoE.quaternion.copy(q);
    if (olhoD) olhoD.quaternion.copy(q);
  }
  if (this.hips){
    this.hips.position.set(this.hipsBase.x + (raiz ? raiz[0] : 0), this.hipsBase.y + (raiz ? raiz[1] : 0), this.hipsBase.z + (raiz ? raiz[2] : 0));
  }
  if (this.vrm && this.vrm.humanoid) this.vrm.humanoid.update();
};

NucleoAnimacao.prototype._dispararMarca = function(evento){
  if (evento === 'pegarCamera') this._anexarCamera();
  else if (evento === 'soltarCamera') this._soltarCamera();
  else if (evento === 'pegarVisao') this.visaoNaMao = true;
  else if (evento === 'soltarVisao') this.visaoNaMao = false;
  this.emitir(evento, {});
};

NucleoAnimacao.prototype.atualizar = function(dtReal){
  var dt = Math.min(0.1, Math.max(0, dtReal || 0)) * this.velocidade;
  this.relogio += dt;
  var T = this.THREE;

  /* --- locomoção --- */
  if (this.movimento && this.vrm){
    var m = this.movimento, pos = this.vrm.scene.position;
    var dx = m.x - pos.x, dz = m.z - pos.z, dist = Math.sqrt(dx * dx + dz * dz);
    if (dist < 0.045){
      pos.x = m.x; pos.z = m.z;
      if (m.rot != null) this.vrm.scene.rotation.y = m.rot;
      var res = m.resolve; this.movimento = null;
      this._definirBase(this.cameraNaMao ? 'segurar_camera' : (this.visaoNaMao ? 'segurando_visao' : 'idle'));
      this.emitir('chegou', { lugar:m.nome });
      if (res) res({ lugar:m.nome });
    } else {
      var passo = Math.min(dist, m.velocidade * dt);
      pos.x += dx / dist * passo; pos.z += dz / dist * passo;
      var alvoYaw = Math.atan2(dx, dz);
      var dyaw = alvoYaw - this.vrm.scene.rotation.y;
      while (dyaw > Math.PI) dyaw -= Math.PI * 2;
      while (dyaw < -Math.PI) dyaw += Math.PI * 2;
      this.vrm.scene.rotation.y += dyaw * Math.min(1, dt * 9);
    }
  }

  /* --- relógio da base --- */
  var cb = this.clipes[this.baseId];
  if (cb){
    var ritmo = 1;
    if (this.movimento){ ritmo = this.movimento.correndo ? 1.55 : (this.movimento.velocidade / 1.05); }
    var tAntes = this.baseT;
    this.baseT += dt * ritmo;
    var marcas = this._marcas(this.baseId);
    for (var mi = 0; mi < marcas.length; mi++){
      var mk = marcas[mi], passou = false;
      if (cb.def.loop){ if (this.baseT >= cb.def.duracao){ var ciclo = Math.floor(this.baseT / cb.def.duracao); var dentro = this.baseT - ciclo * cb.def.duracao; var antesDentro = tAntes - Math.floor(tAntes / cb.def.duracao) * cb.def.duracao; passou = (antesDentro < mk.t && dentro >= mk.t) || ciclo > Math.floor(tAntes / cb.def.duracao) && dentro >= mk.t; } else passou = tAntes < mk.t && this.baseT >= mk.t; }
      else passou = tAntes < mk.t && this.baseT >= mk.t;
      if (passou) this._dispararMarca(mk.evento);
    }
    if (!cb.def.loop && this.baseT >= cb.def.duracao){
      var fim = this._fimBase; this._fimBase = null;
      var proximo = cb.def.fim || 'idle';
      this._definirBase(proximo);
      if (fim && fim.resolve) fim.resolve();
      this.emitir('fim', { animacao:this.baseId });
    }
  }

  /* --- pose da base --- */
  var amostra = this._amostrar(this.baseId, this.baseT);
  var pose = amostra.pose, raiz = amostra.raiz;
  if (this._baseMisturaT < 1 && this._poseBaseAnterior && this._poseBaseAnteriorRaiz){
    this._baseMisturaT = Math.min(1, this._baseMisturaT + dt / 0.22);
    var k = this._baseMisturaT * this._baseMisturaT * (3 - 2 * this._baseMisturaT);
    for (var nb in pose){
      var pa = this._poseBaseAnterior[nb], pb = pose[nb];
      if (!pa) continue;
      pose[nb] = [pa[0] + (pb[0] - pa[0]) * k, pa[1] + (pb[1] - pa[1]) * k, pa[2] + (pb[2] - pa[2]) * k];
    }
    for (var jj = 0; jj < 3; jj++) raiz[jj] = this._poseBaseAnteriorRaiz[jj] + (raiz[jj] - this._poseBaseAnteriorRaiz[jj]) * k;
  }
  this._poseBaseAnterior = {}; for (var nn in pose) this._poseBaseAnterior[nn] = pose[nn].slice();
  this._poseBaseAnteriorRaiz = raiz.slice();

  /* --- gesto (camada superior) --- */
  var emocaoEfetiva = this.emocaoBase;
  if (this.gestoAtual){
    var g = this.gestoAtual, gc = this.clipes[g.id];
    var gtAntes = g.t;
    g.t += dt;
    var gm = this._marcas(g.id);
    for (var gi = 0; gi < gm.length; gi++){
      var gmk = gm[gi], gpass = g.loop ? ((gtAntes < gmk.t && g.t >= gmk.t) || (g.t >= g.dur && gmk.t <= (g.t % g.dur))) : (gtAntes < gmk.t && g.t >= gmk.t);
      if (gpass) this._dispararMarca(gmk.evento);
    }
    if (gc.def.emocao) emocaoEfetiva = gc.def.emocao;
    var gAmostra = this._amostrar(g.id, g.loop ? (g.t % g.dur) : Math.min(g.t, g.dur));
    var w = g.loop ? 1 : Math.min(1, g.t / 0.2, Math.max(0, (g.dur - g.t) / 0.2));
    w = Math.max(0, Math.min(1, w));
    for (var gn in gAmostra.pose){
      if (gn === 'hips' || gn.indexOf('Leg') >= 0 || gn.indexOf('Foot') >= 0 || gn.indexOf('Toes') >= 0) continue;
      if (!pose[gn]) continue;
      pose[gn] = [pose[gn][0] + (gAmostra.pose[gn][0] - pose[gn][0]) * w, pose[gn][1] + (gAmostra.pose[gn][1] - pose[gn][1]) * w, pose[gn][2] + (gAmostra.pose[gn][2] - pose[gn][2]) * w];
    }
    if (!g.loop && g.t >= g.dur){
      var gr = g.resolve; this.gestoAtual = null;
      this.emitir('gestoFim', { gesto:g.id });
      if (gr) gr({ fim:true });
    }
  }
  this.emocaoAtual = emocaoEfetiva;

  /* --- camada procedural --- */
  var t = this.relogio;
  pose.spine[0] += Math.sin(t * 1.55) * 0.35;
  pose.chest[0] += Math.sin(t * 1.55 + 0.4) * 0.6;
  pose.head[1] += Math.sin(t * 0.47) * 0.9;
  pose.head[2] += Math.sin(t * 0.33 + 1.0) * 0.7;
  if (this.falaRestante > 0){
    pose.head[0] += Math.sin(t * 5.2) * 1.2;
    pose.head[2] += Math.sin(t * 3.4) * 1.4;
    pose.chest[0] += Math.sin(t * 3.8) * 0.4;
  }
  var E = EMOCOES[this.emocaoAtual] || EMOCOES.neutra;
  pose.head[0] += E.cabeca[0]; pose.head[1] += E.cabeca[1]; pose.head[2] += E.cabeca[2];
  pose.spine[0] += E.tronco;

  this._aplicarOlhar(pose);
  this._aplicarPose(pose, raiz, dt);
  this._aplicarRosto(dt);
};

NucleoAnimacao.prototype.estado = function(){
  return {
    base:this.baseId, gesto:this.gestoAtual ? this.gestoAtual.id : null, emocao:this.emocaoAtual,
    posicao:this.posicao(), movendo:!!this.movimento, cameraNaMao:this.cameraNaMao,
    falando:this.falaRestante > 0, olhandoCamera:this.olharCameraLigado,
    tempoBase:+this.baseT.toFixed(2), velocidade:this.velocidade,
    visaoNaMao:!!this.visaoNaMao, dormindo:(this.baseId === 'dormindo' || this.baseId === 'deitar')
  };
};

NucleoAnimacao.prototype.lista = function(){
  var r = [];
  for (var id in this.clipes) r.push({ id:id, nome:this.clipes[id].def.nome, tipo:this.clipes[id].def.tipo, duracao:this.clipes[id].def.duracao, loop:!!this.clipes[id].def.loop, categoria:this.clipes[id].def.categoria, descricao:this.clipes[id].def.descricao, quandoUsar:this.clipes[id].def.quandoUsar, exemplo:this.clipes[id].def.exemplo });
  return r;
};

NucleoAnimacao.prototype.manifesto = function(){
  var clipes = [];
  for (var id in this.clipes){
    var d = this.clipes[id].def;
    clipes.push({
      id:id, nome:d.nome, tipo:d.tipo, camada:(d.tipo === 'gesto' ? 'superior (tronco, braços, mãos, cabeça)' : 'corpo inteiro'),
      duracao_s:d.duracao, loop:!!d.loop, categoria:d.categoria, descricao:d.descricao, quandoUsar:d.quandoUsar, exemplo:d.exemplo,
      evento:d.evento || null, fim_automatico:d.fim || null, exigeCamera:!!d.exigeCamera,
      quadros:this.clipes[id].quadros.length, ossos_animados:Object.keys(this.clipes[id].quadros[0].pose).length
    });
  }
  var lugares = [];
  for (var l in this.lugares){ var L = this.lugares[l]; lugares.push({ id:l, nome:L.nome || l, x:L.x, z:L.z, rot:L.rot != null ? L.rot : null }); }
  return {
    nome:'Núcleo de Movimento e Animação — Noa',
    versao:'2.0', autor:'Um jogo criado por Tapazaki · núcleo construído por Tod',
    formato:'VRM 1.0 + biblioteca de clipes procedurais em camadas (sem arquivos de motion capture)',
    personagem:{ nome:'Noa', arquivo:'Noa.vrm', altura_m:1.62, bones_humanoides:54, malhas_com_skinning:true, versao_vrm:2,
      descricao:'Garota anime 3D em VRM 1.0 com skinning (malhas deformáveis com pesos por osso): cabelo preto bob com volume, franja e mechas laterais, olhos azuis grandes de anime com íris em camadas e brilhos, pálpebra de cílios, sobrancelhas, blush, presilha branca, gargantilha preta, corrente com pingente azul-petróleo, moletom preto oversized fora do ombro com alças, meias pretas 3/4, sapatos pretos. Baseada nas imagens enviadas.',
      materiais:'MeshToonMaterial com sombreamento em 4 tons (cel-shaded) + contorno preto (inverted hull)' },
    convencoes:{ unidades:'metros; graus nas poses; +Y para cima; o personagem olha para +Z no repouso',
      eixos:'pivô normalizado VRM 1.0 (T-pose). x = inclinar (frente +), y = girar (esquerda +), z = lateral (direita +)',
      raiz:'hips recebe deslocamento (ex.: sentar = -0,40 m no Y)' },
    camadas:['base (corpo inteiro: idle, andar, correr, sentar, câmera)', 'gesto (sobrepõe tronco/braços/cabeça/dedos por cima da base)', 'rosto (piscar, emoção, boca/fala)', 'olhar (cabeça, pescoço e olhos seguem a câmera ou um alvo)'],
    clipes:clipes,
    gestos:clipes.filter(function(c){ return c.tipo === 'gesto'; }).map(function(c){ return c.id; }),
    bases:clipes.filter(function(c){ return c.tipo === 'corpo'; }).map(function(c){ return c.id; }),
    emocoes:Object.keys(EMOCOES),
    lugares:lugares,
    api:[
      {metodo:'tocar(id)', retorno:'Promise', descricao:'Toca um clipe de corpo inteiro (idle, sentar, levantar, pegar_camera, guardar_camera, segurar_camera, andar, correr, sentada). Se id for gesto, redireciona para gesto().'},
      {metodo:'gesto(id)', retorno:'Promise (resolve no fim)', descricao:'Sobrepõe um gesto de camada superior sem parar as pernas. Gestos em loop (dancar) rodam até pararGesto().'},
      {metodo:'pararGesto()', retorno:'void', descricao:'Encerra o gesto atual (ex.: parar de dançar).'},
      {metodo:'parar()', retorno:'void', descricao:'Para locomoção e gesto e volta para idle (ou segurar_camera).'},
      {metodo:'irPara(lugar|{x,z,rot}, {correndo})', retorno:'Promise (resolve ao chegar)', descricao:'Anda (ou corre) até um lugar nomeado ou coordenada, girando o corpo e usando andar/andar_camera/correr automaticamente.'},
      {metodo:'pegarCamera()', retorno:'Promise', descricao:'Vai até a mesa (lugar "mesa"), se abaixa, pega a câmera e passa a segurá-la. Presa o objeto definido em definirCamera à mão direita.'},
      {metodo:'tirarFoto()', retorno:'Promise', descricao:'Levanta a câmera até o rosto e dispara o evento "foto" (flash). Se não estiver com a câmera, pega primeiro.'},
      {metodo:'fotografarCanto(lugar="canto_janela")', retorno:'Promise', descricao:'Rotina completa: pega a câmera, caminha até o canto, levanta a câmera e tira a foto.'},
      {metodo:'pegarVisao()', retorno:'Promise', descricao:'Vai ao ponto da visão, estende as duas mãos e pega a visão de quem olha o quarto (evento "pegarVisao" em 0,85 s). No app, a câmera de quem assiste passa a acompanhar a mão dela.'},
      {metodo:'visaoParaCama()', retorno:'Promise', descricao:'pegarVisao() → caminha segurando a visão até a cama → visao_cama: deita de barriga para cima com o braço erguido, o rosto bem pertinho de quem olha.'},
      {metodo:'soltarVisao()', retorno:'Promise', descricao:'Levanta (se estiver sentada ou deitada) e devolve a visão — evento "soltarVisao" em 0,65 s; a câmera de quem olha volta sozinha para o enquadramento.'},
      {metodo:'dormirNaCama()', retorno:'Promise', descricao:'Vai até a cama, senta, deita e dorme (clipe dormindo em loop, olhos fechados; combine com emocao("dormindo")).'},
      {metodo:'acordar()', retorno:'Promise', descricao:'Acorda: senta na cama e para em sentada; levantar() para ficar de pé.'},
      {metodo:'guardarCamera()', retorno:'Promise', descricao:'Volta à mesa, abaixa e devolve a câmera ao lugar de origem.'},
      {metodo:'sentarNoLugar()', retorno:'Promise', descricao:'Vai até a beirada da cama (lugar "cama_sentar") e senta.'},
      {metodo:'levantar()', retorno:'Promise', descricao:'Levanta se estiver sentada.'},
      {metodo:'falar(segundos, emocao?)', retorno:'number', descricao:'Abre e fecha a boca por N segundos (lip-sync procedural) e balança a cabeça de leve. Combine com emoção.'},
      {metodo:'boca(0..1|null)', retorno:'void', descricao:'Lip-sync externo manual (ex.: amplitude do áudio/TTS). null volta ao procedural.'},
      {metodo:'emocao(nome)', retorno:'string', descricao:'Emoções: neutra, feliz, triste, surpresa, brava, pensativa, timida. Muda olhos, sobrancelhas, boca, blush e postura.'},
      {metodo:'olharCamera(bool)', retorno:'this', descricao:'Faz cabeça, pescoço e olhos seguirem a câmera (padrão do app).'},
      {metodo:'olharPara(alvo)', retorno:'this', descricao:'Olha para um objeto/alvo com posição x,y,z no mundo. null solta.'},
      {metodo:'definirCamera(prop, {pos,rot})', retorno:'void', descricao:'Registra o objeto 3D da câmera e o encaixe local na mão direita.'},
      {metodo:'definirLugares({...})', retorno:'void', descricao:'Adiciona/atualiza lugares nomeados {x,z,rot?,nome?}.'},
      {metodo:'atualizar(dt)', retorno:'void', descricao:'Chame a cada quadro (dt em segundos).'},
      {metodo:'estado()', retorno:'objeto', descricao:'Base, gesto, emoção, posição, câmera na mão, falando.'},
      {metodo:'manifesto()', retorno:'objeto', descricao:'Devolve este manifesto (biblioteca completa) para uma IA ler.'}
    ],
    eventos:[
      {nome:'foto', quando:'quadro 1,05 s de tirar_foto', uso:'piscar a tela e capturar o quadro'},
      {nome:'pegarCamera', quando:'quadro 0,95 s de pegar_camera', uso:'câmera passa para a mão direita'},
      {nome:'soltarCamera', quando:'quadro 0,95 s de guardar_camera', uso:'câmera volta para o lugar de origem'},
      {nome:'chegou', quando:'ao terminar irPara', dados:'{lugar}'},
      {nome:'gestoFim', quando:'ao terminar um gesto', dados:'{gesto}'},
      {nome:'pegarVisao', quando:'quadro 0,85 s de pegar_visao', uso:'a visão de quem olha passa para as mãos dela (estado.visaoNaMao = true)'},
      {nome:'soltarVisao', quando:'quadro 0,65 s de soltar_visao', uso:'a visão é devolvida (estado.visaoNaMao = false)'}
    ],
    roteiros:[
      {nome:'Cumprimentar', passos:['nucleo.olharCamera(true)', 'nucleo.emocao("feliz")', 'nucleo.gesto("acenar")']},
      {nome:'Pegar a câmera e fotografar o canto', passos:['await nucleo.fotografarCanto("canto_janela")', '// evento "foto" pisca a tela', 'await nucleo.irPara("centro")']},
      {nome:'Pensar antes de responder', passos:['nucleo.gesto("pensar")', 'nucleo.falar(2.5, "pensativa")']},
      {nome:'Sentar na cama', passos:['await nucleo.sentarNoLugar()', 'await nucleo.falar(3, "triste")', 'await nucleo.tocar("levantar")']},
      {nome:'Dançar', passos:['nucleo.gesto("dancar") // loop', '// depois: nucleo.pararGesto()']},
      {nome:'Falar como numa chamada de vídeo', passos:['nucleo.olharCamera(true)', 'nucleo.emocao("feliz")', 'nucleo.falar(4)', 'nucleo.gesto("concordar")']},
      {nome:'Levar a visão para a cama (chamada de vídeo deitada)', passos:['await nucleo.visaoParaCama()', 'nucleo.emocao("feliz")', '// quem olha vê o rosto dela bem pertinho', 'await nucleo.soltarVisao()']},
      {nome:'Dormir na cama', passos:['await nucleo.dormirNaCama()', 'nucleo.emocao("dormindo")', '// para acordar: await nucleo.acordar(); await nucleo.levantar()']}
    ],
    limites:[
      'As poses são procedurais (chaves numéricas de rotação), não captura de movimento — por isso são legíveis e editáveis por outra IA.',
      'Andar/correr não tem desvio de obstáculos: os lugares nomeados ficam em áreas livres do quarto e a linha reta entre eles não cruza móveis.',
      'O lip-sync procedural não conhece fonemas; para sincronia real use boca(0..1) com a amplitude do áudio.',
      'O núcleo foi testado com a Noa (Noa.vrm); em outro VRM 1.0 os gestos funcionam pelos ossos humanoides e as emoções usam o expressionManager como reserva.',
      'A Noa v2 é estilizada e feita em código (sem escultura nem texturas de artista): tem skinning real (malhas que dobram com os ossos) e 54 ossos humanoides, mas o rosto é rígido — olhos, boca e sobrancelhas são peças separadas que escalam para piscar e falar.',
      'A "visão" não é o mesmo objeto que a câmera de fotos: a câmera de fotos é um acessório 3D preso à mão direita; a visão é o ponto de vista de quem olha o quarto, que o app acopla à mão dela enquanto estado.visaoNaMao for true.'
    ]
  };
};

NucleoAnimacao.prototype.sentarNoLugar = function(){
  var self = this;
  var alvo = this.lugares.cama_sentar ? 'cama_sentar' : null;
  if (this.baseId === 'sentada' || this.baseId === 'sentar') return Promise.resolve();
  if (alvo && !this._perto(alvo, 0.25)) return this.irPara(alvo).then(function(){ return self.tocar('sentar'); });
  return this.tocar('sentar');
};
NucleoAnimacao.prototype.levantar = function(){
  if (this.baseId === 'sentada' || this.baseId === 'sentar') return this.tocar('levantar');
  return Promise.resolve();
};

NucleoAnimacao.criar = criar;
NucleoAnimacao.CLIPES = CLIPES;
NucleoAnimacao.REPOUSO = REPOUSO;
NucleoAnimacao.EMOCOES = EMOCOES;
NucleoAnimacao.manifestoEstatico = function(){
  var tmp = Object.create(NucleoAnimacao.prototype); tmp.clipes = {}; tmp.lugares = {}; tmp._prepararClipes();
  return tmp.manifesto();
};
global.NucleoAnimacao = NucleoAnimacao;
})(typeof window !== 'undefined' ? window : this);

