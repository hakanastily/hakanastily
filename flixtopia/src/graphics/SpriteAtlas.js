import { TILE_SIZE, ITEM_ID, isSeedId } from '../core/Constants.js';
import { ITEMS, getItem } from '../data/ItemDatabase.js';
import { createOffscreen, compileMatrix, drawMatrixToCtx, shadeHex } from './PixelMatrix.js';
import { registerParametricSprites } from './ParametricSpriteGen.js';

function createRng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ==================== 16×16 PİKSEL MATRİSLERİ (Bloklar, Makineler, Kilitler, İkonlar) ====================

const MAT_LOCK_PADLOCK = [
  '.....oooooo.....',
  '....oSSHHSSo....',
  '...oSHooooHSo...',
  '...oSo....oSo...',
  '...oSo....oSo...',
  '..ooSoooooSooo..',
  '.oHHHHHHHHHHHMo.',
  '.oHBBBBBBBBBBMo.',
  '.oHBBBEEEEBBBMo.',
  '.oHBBEEeeEEBBMo.',
  '.oHBBEEeeEEBBMo.',
  '.oHBBBEEEEBBBMo.',
  '.oHBBBBBBBBBBMo.',
  '.oMBBBBBBBBBMMo.',
  '.oDDDDDDDDDDDDo.',
  '..oooooooooooo..',
];

const MAT_VENDING = [
  '.oooooooooooooo.',
  'oSSYYYYYYYYYYSSo',
  'oSMMMMMMMMMMMMSo',
  'oSMoooooooMKKKSo',
  'oSMoGGGGGoMKYKSo',
  'oSMoGgggGoMKGKSo',
  'oSMoGgggGoMKRKSo',
  'oSMoGgggGoMKBKSo',
  'oSMoGgggGoMKKKSo',
  'oSMoooooooMKKKSo',
  'oSMMMMMMMMMMMMSo',
  'oSMooooooooooMSo',
  'oSMoDDDDDDDDDMSo',
  'oSMoKKKKKKKKKMSo',
  'oSDDDDDDDDDDDDSo',
  '.oooooooooooooo.',
];

const MAT_MAGPLANT = [
  '.....oooooo.....',
  '....oSSHHSSo....',
  '...ooCCCCCCoo...',
  '..oSSMMMMMMSSo..',
  '.oSMooooooooMSo.',
  '.oSMoGGGGGGGoMo.',
  'oSSMoGGHHHGGMoSo',
  'oSSMoGGHWGGGMoSo',
  'oSSMoGGGGGGGMoSo',
  'oSSMoGDDDDGGMoSo',
  '.oSMooooooooMSo.',
  '.oSMMMMMMMMMMSo.',
  '.oSYKYKYKYKYKSo.',
  '.oSYKYKYKYKYKSo.',
  '.oSDDDDDDDDDDSo.',
  '.oooooooooooooo.',
];

const MAT_GAIA = [
  '......oooo......',
  '.....oGGGGoo....',
  '....oGHHHHGo....',
  '...oGHWGGGGGo...',
  '...oGGGGGGGDo...',
  '....oGGGGGDo....',
  '.....oGGGDo.....',
  '......oooo......',
  '...oooooooooo...',
  '..oGGSSSSSSGGo..',
  '..oGSSSSSSSSGo..',
  '.oSSSSYYYYSSSSo.',
  '.oSSSDYYYYDSSSo.',
  '.oSDDDDDDDDDDSo.',
  '.oDDDDDDDDDDDDo.',
  '.oooooooooooooo.',
];

const MAT_UT = [
  '.oooooooooooooo.',
  'oBBBBBBBBBBBBBBo',
  'oBHHBBBBBBBBHHBo',
  'oBHooooooooooHBo',
  'oBBoCCCCCCCCoBBo',
  'oBBoCHHHHHCCoBBo',
  'oBBoCHWWWWCCoBBo',
  'oBBoCHWWWWCCoBBo',
  'oBBoCHCCCCCDoBBo',
  'oBBoCCDDDDDDoBBo',
  'oBBoCCCCCCCCoBBo',
  'oBBoDDDDDDDDoBBo',
  'oBBooooooooooBBo',
  'oBHHDDDDDDDDHHBo',
  'oBDDDDDDDDDDDDBo',
  '.oooooooooooooo.',
];

const MAT_DISPLAY_BOX = [
  '.oooooooooooooo.',
  'oPPooooooooooPPo',
  'oPoGGWWGGGGGGoo.',
  'oPoGWGGGGGGGGPo.',
  'oPoGgggggggggPo.',
  'oPoGgggggggggPo.',
  'oPoGgggggggggPo.',
  'oPoGgggggggggPo.',
  'oPoGgggggggggPo.',
  'oPoGgggggggggPo.',
  'oPoGGGGGGGGGGPo.',
  'oPPooooooooooPPo',
  'oPPPPYYYYYYPPPPo',
  'oPDDPYYYYYYPDDPo',
  'oDDDDDDDDDDDDDDo',
  '.oooooooooooooo.',
];

const MAT_DONATION_BOX = [
  '................',
  '................',
  '................',
  '.oooooooooooooo.',
  'oYYYYYYYYYYYYYYo',
  'oYYooooooooooYYo',
  'oYBBBBBBBBBBBBYo',
  'oBBBBBBBBBBBBBBo',
  'oBBBooBBBBooBBBo',
  'oBBoRRoBBoRRoBBo',
  'oBBoRRRRRRRRoBBo',
  'oBBBoRRRRRRoBBBo',
  'oBBBBooRRooBBBBo',
  'oDDDDDDooDDDDDDo',
  'oDDDDDDDDDDDDDDo',
  '.oooooooooooooo.',
];

const MAT_MANNEQUIN = [
  '.....oooooo.....',
  '....oHHBBBBo....',
  '....oHBBBBMo....',
  '....oBBBBMMo....',
  '.....oMMMMo.....',
  '....oooooooo....',
  '...oHBBBBBBMo...',
  '...oHBBBBBBMo...',
  '...oBBBBBBBMo...',
  '....oBBBBMMo....',
  '.....ooWWoo.....',
  '......oWwo......',
  '......oWwo......',
  '....oooWwooo....',
  '...oWWWWWWWWo...',
  '...oooooooooo...',
];

const MAT_CHANDELIER_F0 = [
  '.......oo.......',
  '......oGYo......',
  '......oGDo......',
  '..oo..oGYo..oo..',
  '.oFYoo.oo.ooYFo.',
  '.oWWo.oFYoo.WWo.',
  '.oWWo.oWWo.oWWo.',
  'ooGGoooWWoooGGoo',
  'oYYYYYYYYYYYYYYo',
  'oDDDDGGGGGGDDDDo',
  '..oo.oGDDGo.oo..',
  '..oCo.oCCo.oCo..',
  '..oWo.oWWo.oWo..',
  '...o..oCCo..o...',
  '.......oo.......',
  '................',
];

const MAT_CHANDELIER_F1 = [
  '.......oo.......',
  '......oGYo......',
  '......oGDo......',
  '.oo...oGYo...oo.',
  '.oYFoo.oo.ooFYo.',
  '.oWWo.oYFo.oWWo.',
  '.oWWo.oWWo.oWWo.',
  'ooGGoooWWoooGGoo',
  'oYYYYYYYYYYYYYYo',
  'oDDDDGGGGGGDDDDo',
  '..oo.oGDDGo.oo..',
  '..oWo.oCCo.oWo..',
  '..oCo.oWWo.oCo..',
  '...o..oCCo..o...',
  '.......oo.......',
  '................',
];

const MAT_TORCH_F0 = [
  '.......oo.......',
  '......oYYo......',
  '.....oYWWYo.....',
  '.....oFYYFo.....',
  '....oRFFFFRo....',
  '.....oRFFRo.....',
  '.....oooooo.....',
  '.....oSSSSo.....',
  '......oWWo......',
  '......oWwo......',
  '......oWwo......',
  '......oWwo......',
  '......oWwo......',
  '......oWwo......',
  '......oWwo......',
  '......oooo......',
];

const MAT_TORCH_F1 = [
  '......oo........',
  '.....oYYo.......',
  '.....oYWWYo.....',
  '....oFFYYFo.....',
  '.....oFFFFRo....',
  '.....oRFFRo.....',
  '.....oooooo.....',
  '.....oSSSSo.....',
  '......oWWo......',
  '......oWwo......',
  '......oWwo......',
  '......oWwo......',
  '......oWwo......',
  '......oWwo......',
  '......oWwo......',
  '......oooo......',
];

const MAT_WHITE_DOOR = [
  '....oooooooo....',
  '...oSSSSSSSSo...',
  '..oSWWWWWWWWSo..',
  '..oSWCCCCCCWSo..',
  '..oSWCWWWWCWSo..',
  '..oSWCWWWWCWSo..',
  '..oSWCCCCCCWSo..',
  '..oSWCWWWWCWSo..',
  '..oSWCWWWWYYSo..',
  '..oSWCWWWWGYSo..',
  '..oSWCCCCCCWSo..',
  '..oSWCWWWWCWSo..',
  '..oSWCWWWWCWSo..',
  '..oSWWWWWWWWSo..',
  '.ooSSSSSSSSSSoo.',
  '.oooooooooooooo.',
];

const MAT_WOOD_DOOR = [
  '....oooooooo....',
  '...oDDDDDDDDo...',
  '..oDHHBBBBBBDo..',
  '..oDHooooooBDo..',
  '..oDHoMMMMoBDo..',
  '..oDHoMMMMoBDo..',
  '..oDHooooooBDo..',
  '..oDBBBBBBBBDo..',
  '..oDBoooooYYDo..',
  '..oDBoMMMoGYDo..',
  '..oDBoMMMoBBDo..',
  '..oDBoMMMoBBDo..',
  '..oDBoooooBBDo..',
  '..oDDDDDDDDDDo..',
  '.ooDDDDDDDDDDoo.',
  '.oooooooooooooo.',
];

const MAT_DUNGEON_DOOR = [
  '....oooooooo....',
  '...oDDDDDDDDo...',
  '..oDSSSSSSSSDo..',
  '..oDSKKSKKSKDo..',
  '..oDSKKSKKSKDo..',
  '..oDSKKSKKSKDo..',
  '..oDSSSSSSSSDo..',
  '..oDDDDDDDDDDo..',
  '..oDSSSSSSYYDo..',
  '..oDSDDDDDGYDo..',
  '..oDSDDDDDSSDo..',
  '..oDSSSSSSSSDo..',
  '..oDSDDDDDSSDo..',
  '..oDDDDDDDDDDo..',
  '.ooDDDDDDDDDDoo.',
  '.oooooooooooooo.',
];

const MAT_SIGN = [
  '................',
  '.oooooooooooooo.',
  'oHHHHHHHHHHHHHMo',
  'oHBBBBBBBBBBBBMo',
  'oHBBttttttttBBMo',
  'oHBBBBBBBBBBBBMo',
  'oHBBttttttBBBBMo',
  'oHBBBBBBBBBBBBMo',
  'oMMMMMMMMMMMMMMo',
  '.ooooooWWoooooo.',
  '......oWwo......',
  '......oWwo......',
  '......oWwo......',
  '......oWwo......',
  '.....ooWwoo.....',
  '.....oooooo.....',
];

const MAT_SPIKES = [
  '................',
  '................',
  '................',
  '................',
  '..o....o....o...',
  '.oRo..oRo..oRo..',
  '.oWo..oWo..oWo..',
  '.oWHo.oWHo.oWHo.',
  'oWSMooWSMooWSMoo',
  'oWSMooWSMooWSMoo',
  'oWSMMoWSMMoWSMMo',
  'oWSDMoWSDMoWSDMo',
  'oDDDDDDDDDDDDDDo',
  'oSSSSSSSSSSSSSSo',
  'oDDDDDDDDDDDDDDo',
  'oooooooooooooooo',
];

const MAT_BOUNCER = [
  '....oooooooo....',
  '..ooRRRRRRRRoo..',
  '.oRRHHHHHHHHHRo.',
  '.oRHYYYYYYYYHRo.',
  'oRHYWWYYYYWWYHRo',
  'oRHYWYYYYYYWYHRo',
  'oRHYWWYWWYWWYHRo',
  'oRHYYYYWWYYYYHRo',
  'oRHYYYYWWYYYYHRo',
  'oRHYWWYWWYWWYHRo',
  'oRHYWYYYYYYWYHRo',
  'oRHYWWYYYYWWYHRo',
  '.oRHYYYYYYYYDRo.',
  '.oRRDDDDDDDDDRo.',
  '..ooRRRRRRRRoo..',
  '....oooooooo....',
];

const MAT_MUSHROOM = [
  '....oooooooo....',
  '..ooRRRRRRRRoo..',
  '.oRRWWWRRRRWWRo',
  'oRRRWWWRRRRRRRRo',
  'oRRRRRRRRWWWRRRo',
  'oRRRRRRRRWWWRRRo',
  'oRRWWWRRRRRRRRRo',
  'oDDDDDDDDDDDDDDo',
  '.oooSSSSSSSSooo.',
  '....oSWWWSSo....',
  '....oSWWWSSo....',
  '....oSWWWSSo....',
  '....oSWWWSSo....',
  '....oSSSSSSo....',
  '...ooSSSSSSoo...',
  '...oooooooooo...',
];

const MAT_CHEST = [
  '................',
  '................',
  '.oooooooooooooo.',
  'oGGHHHHHHHHHHGGo',
  'oGGBBBBBBBBBBGGo',
  'oGGYYYYYYYYYYGGo',
  'oYYYYYYGGYYYYYYo',
  'oGGGGGGYGGGGGGGo',
  'oGGBBBGYGBBBBGGo',
  'oGGBBBGGRBBBBGGo',
  'oGGBBBBGGGBBBGGo',
  'oGGBBBBBBBBBBGGo',
  'oGGDDDDDDDDDDGGo',
  'oGGDDDDDDDDDDGGo',
  'oGGGGGGGGGGGGGGo',
  '.oooooooooooooo.',
];

const MAT_FLOWER = [
  '.....oooooo.....',
  '....oPPWWPPo....',
  '...oPPPPPPPPo...',
  '..oPPPCCCCPPPo..',
  '..oPPCCCCCCPPo..',
  '..oPPPCCCCPPPo..',
  '...oPPPPPPPPo...',
  '....oPPDDPPo....',
  '.....ooGooo.....',
  '......oGo.......',
  '....oooGooo.....',
  '...oGGGGoGGo....',
  '....oooGooo.....',
  '......oGo.......',
  '......oGo.......',
  '......ooo.......',
];

const MAT_BUSH = [
  '................',
  '................',
  '................',
  '....oooooooo....',
  '..ooHHHHHHHHoo..',
  '.oHHBBBBBBBBHHo.',
  'oHHBBBRRBBBBBBBo',
  'oHBBBBBBBBBBBBMo',
  'oBBBBBBBBBRRBBMo',
  'oBBBBBBBBBBBBBMo',
  'oMBBBRRBBBBBBMMo',
  'oMBBBBBBBBBBBMMo',
  'oMMBBBBBBBBBMMMo',
  'oDDDDDDDDDDDDDDo',
  '.oooooooooooooo.',
  '................',
];

const MAT_SEED = [
  '.......oo.......',
  '......oGGo......',
  '.......oGGo.....',
  '.....oooooo.....',
  '....oAAHHAAo....',
  '...oAAHAAAAAo...',
  '...oBBBBBBBBo...',
  '...oBBBBBBBBo...',
  '...oAAAAAAAAo...',
  '...oAAAAAAAAo...',
  '...oBBBBBBBBo...',
  '...oBBBBBBBBo...',
  '....oADDDDAo....',
  '.....oDDDDoo....',
  '......oooo......',
  '................',
];

// 5 Seviye Fasetli Elmas (Gem) 16×16 — 3 Parıltı Karesi!
const MAT_GEM_F0 = [
  '......oooo......',
  '.....oHHHHo.....',
  '....oHHWWBBo....',
  '...oHHWWBBBBo...',
  '..oHHWBBBBBBMo..',
  '.oHHBBBBBBBBMMo.',
  '.oHBBBBBBBBBBMo.',
  '.oBBBBBBBBBBMMo.',
  '.oBBBBBBBBBBMMo.',
  '.oMBBBBBBBBMMDo.',
  '..oMBBBBBBMMDo..',
  '...oMBBBBMMDo...',
  '....oMBBMMDo....',
  '.....oDDDDo.....',
  '......oooo......',
  '................',
];

const MAT_GEM_F1 = [
  '......oooo......',
  '.....oWWWWo.....',
  '....oWWWWBBo....',
  '...oHHWWBBBBo...',
  '..oHHBBBBBBBMo..',
  '.oHHBBBBBBBBMMo.',
  '.oHBBBBWWBBBBMo.',
  '.oBBBBWWWWBBMMo.',
  '.oBBBBWWBBBBMMo.',
  '.oMBBBBBBBBMMDo.',
  '..oMBBBBBBMMDo..',
  '...oMBBBBMMDo...',
  '....oMBBMMDo....',
  '.....oDDDDo.....',
  '......oooo......',
  '................',
];

const MAT_GEM_F2 = [
  '......oooo......',
  '.....oHHHHo.....',
  '....oHHBBBBo....',
  '...oHHBBBBWBo...',
  '..oHHBBBBWWBMo..',
  '.oHHBBBBBBWWMMo.',
  '.oHBBBBBBBBBBMo.',
  '.oBBBBBBBBBBMMo.',
  '.oBBBBBBBBWWMMo.',
  '.oMBBBBBBBWWMDo.',
  '..oMBBBBBBMMDo..',
  '...oMBBBBMMDo...',
  '....oMBBMMDo....',
  '.....oDDDDo.....',
  '......oooo......',
  '................',
];

// 4 Aşamalı Pixel-Art Ağaç Matrisleri (16×16, 32×32 keskin render)
const MAT_TREE_S0 = [
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '.....oooooo.....',
  '....oLLHHLLo....',
  '....oLLBBLLo....',
  '.....ooTTTo.....',
  '......oTTo......',
  '......oTdo......',
  '.....oooooo.....',
];

const MAT_TREE_S1 = [
  '................',
  '................',
  '................',
  '................',
  '....oooooooo....',
  '...oLLHHHHLLo...',
  '..oLLBBLLBBLLo..',
  '..oLLLLLLBBBBMo.',
  '...oLLBBBBMMMo..',
  '....oooTToooo...',
  '......oTTo......',
  '......oTdo......',
  '......oTdo......',
  '......oTdo......',
  '.....ooTdoo.....',
  '.....oooooo.....',
];

const MAT_TREE_S2 = [
  '................',
  '...oooooooooo...',
  '..oLLHHHHHHLLo..',
  '.oLLHBBBBBBLLLo.',
  '.oLLBBBBBBBBBMo.',
  'oLLBBBLLLLBBBBMo',
  'oLLBBBBBBBBBBMMo',
  '.oLBBBBBBBBBBMo.',
  '..oMMBBBBBBMMMo.',
  '...ooooTTooooo..',
  '......oTTo......',
  '......oTdo......',
  '......oTdo......',
  '......oTdo......',
  '.....ooTdoo.....',
  '....oooooooo....',
];

const MAT_TREE_S3 = [
  '..oooooooooooo..',
  '.oLLHHHHHHHHLLo.',
  'oLLHBBFFFFBBLLLo',
  'oLLBBBFWWFBBBBMo',
  'oLLBBBFFFFBBBBMo',
  'oLBBBBBBBBFFBBMo',
  'oLBBFFBBBBWFBBMo',
  'oLBBWFBBBBFFBBMo',
  '.oMBFFBBBBBBMMo.',
  '..ooMMTTTTMMoo..',
  '....oooTTdooo...',
  '......oTTdo.....',
  '......oTTdo.....',
  '.....oTTTdo.....',
  '....ooTTTdoo....',
  '....oooooooo....',
];

// 16×16 Envanter & Kozmetik İkon Matrisleri (Sıfır ilkel dikdörtgen!)
const ICON_ANGEL_WINGS = [
  '..ooo......ooo..',
  '.oWWWo....oWWWo.',
  'oWHWWWo..oWWWHWo',
  'oWWWBWooooWBWWWo',
  'oWWBBWoGGowBBWWo',
  '.oWBBWoYYoWBBWo.',
  '.oWWBWoGGowBWWo.',
  '..oWBBooooBBWo..',
  '..oWWBWo.oBWWo..',
  '...oWBBooBBWo...',
  '...oWWBo.oBWWo..',
  '....oWBo.oBWo...',
  '.....oo...oo....',
  '................',
  '................',
  '................',
];

const ICON_DEVIL_WINGS = [
  '.oo..........oo.',
  'oKko........okKo',
  'oKRko......okRKo',
  'oKRRko.oo.okRRKo',
  'oKRDRkoKKokRDRKo',
  '.oKDRKoRRokRDKo.',
  '.oKDDKoDDokDDKo.',
  '..oKDRKooKRDKo..',
  '..oKDKo..oKDKo..',
  '...oKo....oKo...',
  '....o......o....',
  '................',
  '................',
  '................',
  '................',
  '................',
];

const ICON_CROWN = [
  '................',
  '................',
  '..oo...oo...oo..',
  '.oYYo.oYYo.oYYo.',
  '.oYGo.oGGo.oGYo.',
  '.oYGGooGGooGGYo.',
  '.oGGGGGGGGGGGGo.',
  '.oGGBGGRRGGBGGo.',
  '.oGGGGGRRGGGGGo.',
  '.oGDDDDDDDDDDGo.',
  '.oDDDDDDDDDDDDo.',
  '..oooooooooooo..',
  '................',
  '................',
  '................',
  '................',
];

const ICON_HALO = [
  '................',
  '................',
  '................',
  '....oooooooo....',
  '..ooYYYYYYYYoo..',
  '.oYYWWWWWWWWYYo.',
  '.oYYooooooooYYo.',
  '.oYYo......oYYo.',
  '.oYYooooooooYYo.',
  '..ooYYYYYYYYoo..',
  '....oooooooo....',
  '................',
  '................',
  '................',
  '................',
  '................',
];

const ICON_RAYMAN_FIST = [
  '................',
  '....oooooooo....',
  '..ooCCCCCCCCoo..',
  '.oCCWWWWWWWWCCo.',
  '.oCWGGWWWWGGWCo.',
  '.oCWWWWWWWWWWCo.',
  '.oCWWCWCCWCWWCo.',
  '.oCWWCWCCWCWWCo.',
  '.oCWWWWWWWWWWCo.',
  '.oCCBBBBBBBBCCo.',
  '..ooBBBBBBBBoo..',
  '....oooooooo....',
  '................',
  '................',
  '................',
  '................',
];

const ICON_PICKAXE = [
  '......oooooo....',
  '....ooHHMMMMoo..',
  '...oHHMMMMMMMDo.',
  '..oHMoo..ooMMDo.',
  '..oo....oWwoMDo.',
  '.......oWwo.oDo.',
  '......oWwo...oo.',
  '.....oWwo.......',
  '....oWwo........',
  '...oWwo.........',
  '..oWwo..........',
  '.oWwo...........',
  '.ooo............',
  '................',
  '................',
  '................',
];

const ICON_SCYTHE = [
  '....oooooooo....',
  '..ooYYYYFFFFoo..',
  '.oYYFFFFRRRRRRo.',
  '.oYFRoo..ooRRRo.',
  '.ooo....oKkoRRo.',
  '.......oKko.oFo.',
  '......oKko...o..',
  '.....oKko.......',
  '....oKko........',
  '...oKko.........',
  '..oKko..........',
  '.oKko...........',
  '.ooo............',
  '................',
  '................',
  '................',
];

const ICON_FIST = [
  '................',
  '................',
  '....oooooooo....',
  '..ooHHHHHHHHoo..',
  '.oHHBBBBBBBBMMo.',
  '.oHBBMBBMBBMBMo.',
  '.oHBBMBBMBBMBMo.',
  '.oHBBBBBBBBBBMo.',
  '.oHMMMMMMMMMMMo.',
  '.oMBBBBBBBBBMMo.',
  '..oDDDDDDDDDDo..',
  '...oooooooooo...',
  '................',
  '................',
  '................',
  '................',
];

const ICON_WRENCH = [
  '........ooooo...',
  '.......oSSHHSo..',
  '......oSHooHSo..',
  '......oSo..oo...',
  '......oSHoo.....',
  '.....oSSHHSo....',
  '....oSSHHSo.....',
  '...oSSHHSo......',
  '..oSSHHSo.......',
  '.oSSHHSo........',
  '.oSDDSo.........',
  '..oooo..........',
  '................',
  '................',
  '................',
  '................',
];

const ICON_BAN_WAND = [
  '.........ooooo..',
  '........oRRRRRo.',
  '.......oRYYYYRo.',
  '.......oRYWWYRo.',
  '.......oRYYYYRo.',
  '......ooRRRRRo..',
  '.....oPPooRRo...',
  '....oPPPo.......',
  '...oPPPo........',
  '..oPPPo.........',
  '.oPPPo..........',
  '.oDDPo..........',
  '..ooo...........',
  '................',
  '................',
  '................',
];

const ICON_HOODIE = [
  '....oooooooo....',
  '...oHHBBBBHHo...',
  '..ooHBBBBBBHoo..',
  '.oHHBWBBBBWBHHo.',
  '.oHBBWBBBBWBBMo.',
  '.oHBBWBBBBWBBMo.',
  '.oHBBBBBBBBBBMo.',
  '.oHBBMMMMMMBBMo.',
  '.oHBMDDDDDDMBMo.',
  '.oHBMDDDDDDMBMo.',
  '.oHBBBBBBBBBBMo.',
  '..oDDDDDDDDDDo..',
  '...oooooooooo...',
  '................',
  '................',
  '................',
];

const ICON_JEANS = [
  '...oooooooooo...',
  '...oKKYYYYKKo...',
  '...oHHHHHHHHo...',
  '...oHBBBBBBMo...',
  '...oHBBBBBBMo...',
  '...oHBBooBBMo...',
  '...oHBMooBBMo...',
  '...oHBMooBBMo...',
  '...oHBMooBBMo...',
  '...oHBMooBBMo...',
  '...oDDMooDDMo...',
  '...oooo..oooo...',
  '................',
  '................',
  '................',
  '................',
];

const ICON_SNEAKERS = [
  '................',
  '................',
  '................',
  '................',
  '..oooo....oooo..',
  '.oHHHHo..oHHHHo.',
  '.oHBBBo..oHBBBo.',
  'oHBYBBo.oHBYBBo.',
  'oHBBBBo.oHBBBBo.',
  'oWWWWWo.oWWWWWo.',
  'oDDDDDo.oDDDDDo.',
  '.ooooo...ooooo..',
  '................',
  '................',
  '................',
  '................',
];

export class SpriteAtlas {
  constructor() {
    this.autoTileSheets = new Map();       // itemId -> canvas (512×32)
    this.animatedAutoTiles = new Map();    // itemId -> [canvas0, canvas1, canvas2]
    this.staticTiles = new Map();          // itemId -> canvas (32×32)
    this.animatedStaticTiles = new Map();  // itemId -> [canvas0, canvas1, ...]
    this.icons = new Map();                // itemId -> canvas (32×32)
    this.seedIcons = new Map();
    this.treeCache = new Map();            // blockId -> [stage0, stage1, stage2, stage3]
    this.gemFrames = new Map();            // value (1,5,10,50,100) -> [f0, f1, f2]
    this.blockPalettes = new Map();
    this.cracks = [];
    this.checkpointActiveSprite = null;
    this.growtokenIcon = null;
  }

  build() {
    // 1. 16 durumlu Auto-Tile bloklar (16×16 pixel-art doku -> 32×32 keskin render)
    this._buildAutoTile(ITEM_ID.DIRT, (ctx, ox, m) => this._drawDirt(ctx, ox, m));
    this._buildAutoTile(ITEM_ID.GRASS, (ctx, ox, m) => this._drawGrass(ctx, ox, m));
    this._buildAutoTile(ITEM_ID.ROCK, (ctx, ox, m) => this._drawRock(ctx, ox, m));
    this._buildAutoTile(ITEM_ID.WOOD_BLOCK, (ctx, ox, m) => this._drawWoodBlock(ctx, ox, m));
    this._buildAutoTile(ITEM_ID.BRICK, (ctx, ox, m) => this._drawBrick(ctx, ox, m));
    this._buildAutoTile(ITEM_ID.GLASS_PANE, (ctx, ox, m) => this._drawGlassPane(ctx, ox, m));
    this._buildAutoTile(ITEM_ID.GREY_BLOCK, (ctx, ox, m) => this._drawPatternBlock(ctx, ox, m, '#94a3b8', '#cbd5e1', '#64748b', '#334155', 601));
    this._buildAutoTile(ITEM_ID.STONE_WALL, (ctx, ox, m) => this._drawStoneWall(ctx, ox, m));
    this._buildAutoTile(ITEM_ID.SAND, (ctx, ox, m) => this._drawPatternBlock(ctx, ox, m, '#eab676', '#fae0b8', '#c79252', '#754d21', 602));
    this._buildAutoTile(ITEM_ID.ICE, (ctx, ox, m) => this._drawIce(ctx, ox, m));
    this._buildAutoTile(ITEM_ID.GOLD_BLOCK, (ctx, ox, m) => this._drawMetalBlock(ctx, ox, m, '#eab308', '#fef08a', '#a16207', '#713f12'));
    this._buildAutoTile(ITEM_ID.CRYSTAL_BLOCK, (ctx, ox, m) => this._drawCrystalBlock(ctx, ox, m));
    this._buildAutoTile(ITEM_ID.OBSIDIAN, (ctx, ox, m) => this._drawObsidian(ctx, ox, m));
    this._buildAutoTile(ITEM_ID.NEON_BLOCK, (ctx, ox, m) => this._drawNeonBlock(ctx, ox, m));
    this._buildAutoTile(ITEM_ID.BARN_BLOCK, (ctx, ox, m) => this._drawBarnBlock(ctx, ox, m));
    this._buildAutoTile(ITEM_ID.STEEL_BLOCK, (ctx, ox, m) => this._drawMetalBlock(ctx, ox, m, '#64748b', '#cbd5e1', '#475569', '#1e293b'));
    this._buildAutoTile(ITEM_ID.SANDSTONE, (ctx, ox, m) => this._drawSandstone(ctx, ox, m));

    // 2. 3 Karelik Canlı Animasyonlu Lav (Auto-Tile!)
    const lavaFrames = [0, 1, 2].map((frame) => {
      const sheet = createOffscreen(TILE_SIZE * 16, TILE_SIZE);
      const ctx = sheet.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      for (let mask = 0; mask < 16; mask++) {
        this._drawLava(ctx, mask * TILE_SIZE, mask, frame);
      }
      return sheet;
    });
    this.animatedAutoTiles.set(ITEM_ID.LAVA, lavaFrames);
    this.autoTileSheets.set(ITEM_ID.LAVA, lavaFrames[0]);

    // 3. Animasyonlu Statik Bloklar (Water 3 kare, Torch 2 kare, Chandelier 2 kare)
    const waterFrames = [0, 1, 2].map((f) => {
      const c = createOffscreen(TILE_SIZE, TILE_SIZE);
      this._drawWater(c.getContext('2d'), f);
      return c;
    });
    this.animatedStaticTiles.set(ITEM_ID.WATER, waterFrames);
    this.staticTiles.set(ITEM_ID.WATER, waterFrames[0]);

    const torchPal = { o: '#1e1b18', Y: '#fde047', W: '#ffffff', F: '#f97316', R: '#ef4444', S: '#64748b', w: '#784421' };
    const torchFrames = [
      compileMatrix(MAT_TORCH_F0, { ...torchPal, W: '#b57b42', w: '#784421', Y: '#fde047' }, { scale: 2 }),
      compileMatrix(MAT_TORCH_F1, { ...torchPal, W: '#b57b42', w: '#784421', Y: '#fde047' }, { scale: 2 }),
    ];
    this.animatedStaticTiles.set(ITEM_ID.TORCH, torchFrames);
    this.staticTiles.set(ITEM_ID.TORCH, torchFrames[0]);

    const chandPal = { o: '#451a03', G: '#eab308', Y: '#fef08a', D: '#a16207', F: '#f97316', W: '#ffffff', C: '#7dd3fc' };
    const chandFrames = [
      compileMatrix(MAT_CHANDELIER_F0, chandPal, { scale: 2 }),
      compileMatrix(MAT_CHANDELIER_F1, chandPal, { scale: 2 }),
    ];
    this.animatedStaticTiles.set(ITEM_ID.CHANDELIER, chandFrames);
    this.staticTiles.set(ITEM_ID.CHANDELIER, chandFrames[0]);

    // 4. Piksel Matrisi Statik Bloklar & Makineler
    this._buildStatic(ITEM_ID.CAVE_BG, (ctx) => this._drawCaveBg(ctx));
    this._buildStatic(ITEM_ID.WOOD_BG, (ctx) => this._drawWoodBg(ctx));
    this._buildStatic(ITEM_ID.RED_BRICK_BG, (ctx) => this._drawRedBrickBg(ctx));
    this._buildStatic(ITEM_ID.STONE_BG, (ctx) => this._drawStoneBg(ctx));
    this._buildStatic(ITEM_ID.CHECKER_BG, (ctx) => this._drawCheckerBg(ctx));
    this._buildStatic(ITEM_ID.BEDROCK, (ctx) => this._drawBedrock(ctx));
    this._buildStatic(ITEM_ID.WOOD_PLATFORM, (ctx) => this._drawWoodPlatform(ctx));
    this._buildStatic(ITEM_ID.CLOUD_BLOCK, (ctx) => this._drawCloudBlock(ctx));
    this._buildStatic(ITEM_ID.WINDOW, (ctx) => this._drawWindow(ctx));
    this._buildStatic(ITEM_ID.PORTCULLIS, (ctx) => this._drawPortcullis(ctx));
    this._buildStatic(ITEM_ID.WOOD_FENCE, (ctx) => this._drawFence(ctx));
    this._buildStatic(ITEM_ID.SUGAR_CANE, (ctx) => this._drawSugarCane(ctx));

    this.staticTiles.set(ITEM_ID.WHITE_DOOR, compileMatrix(MAT_WHITE_DOOR, { o: '#334155', S: '#cbd5e1', W: '#ffffff', C: '#bae6fd', Y: '#fde047', G: '#d97706' }, { scale: 2 }));
    this.staticTiles.set(ITEM_ID.DOOR, compileMatrix(MAT_WOOD_DOOR, { o: '#261408', D: '#5c3615', H: '#d99b5e', B: '#9a5b25', M: '#784421', Y: '#fde047', G: '#ca8a04' }, { scale: 2 }));
    this.staticTiles.set(ITEM_ID.DUNGEON_DOOR, compileMatrix(MAT_DUNGEON_DOOR, { o: '#020617', D: '#1e293b', S: '#64748b', K: '#0f172a', Y: '#facc15', G: '#b45309' }, { scale: 2 }));
    this.staticTiles.set(ITEM_ID.SIGN, compileMatrix(MAT_SIGN, { o: '#261408', H: '#e7b377', B: '#c48647', M: '#8c5523', t: '#4a2a0f', W: '#a16207', w: '#6b3e18' }, { scale: 2 }));
    this.staticTiles.set(ITEM_ID.SPIKES, compileMatrix(MAT_SPIKES, { o: '#0f172a', R: '#ef4444', W: '#ffffff', H: '#e2e8f0', S: '#94a3b8', M: '#64748b', D: '#334155' }, { scale: 2 }));
    this.staticTiles.set(ITEM_ID.BOUNCER, compileMatrix(MAT_BOUNCER, { o: '#4c0519', R: '#e11d48', H: '#fda4af', D: '#9f1239', Y: '#facc15', W: '#ffffff' }, { scale: 2 }));
    this.staticTiles.set(ITEM_ID.MUSHROOM, compileMatrix(MAT_MUSHROOM, { o: '#2b0909', R: '#ef4444', D: '#991b1b', W: '#ffffff', S: '#d6d3d1' }, { scale: 2 }));
    this.staticTiles.set(ITEM_ID.TREASURE_CHEST, compileMatrix(MAT_CHEST, { o: '#261408', G: '#eab308', Y: '#fef08a', H: '#d97706', B: '#9a5b25', D: '#5c3615', R: '#ef4444' }, { scale: 2 }));
    this.staticTiles.set(ITEM_ID.DAISY, compileMatrix(MAT_FLOWER, { o: '#1e293b', P: '#f8fafc', W: '#ffffff', D: '#cbd5e1', C: '#facc15', G: '#22c55e' }, { scale: 2 }));
    this.staticTiles.set(ITEM_ID.ROSE, compileMatrix(MAT_FLOWER, { o: '#2b0909', P: '#e11d48', W: '#fda4af', D: '#9f1239', C: '#881337', G: '#16a34a' }, { scale: 2 }));
    this.staticTiles.set(ITEM_ID.BUSH, compileMatrix(MAT_BUSH, { o: '#052e16', H: '#4ade80', B: '#16a34a', M: '#15803d', D: '#14532d', R: '#f43f5e' }, { scale: 2 }));

    // Makineler (16×16 Piksel Matrisi!)
    this.staticTiles.set(ITEM_ID.VENDING_MACHINE, compileMatrix(MAT_VENDING, {
      o: '#082f49', S: '#0369a1', M: '#0284c7', D: '#0c4a6e', Y: '#facc15',
      G: 'rgba(186,230,253,0.45)', g: 'rgba(12,74,110,0.85)', K: '#1e293b', R: '#ef4444', B: '#38bdf8',
    }, { scale: 2 }));

    this.staticTiles.set(ITEM_ID.MAGPLANT_5000, compileMatrix(MAT_MAGPLANT, {
      o: '#0f172a', S: '#94a3b8', H: '#e2e8f0', M: '#475569', D: '#334155', C: '#38bdf8',
      G: '#22c55e', W: '#ffffff', Y: '#facc15', K: '#1e293b',
    }, { scale: 2 }));

    this.staticTiles.set(ITEM_ID.GAIAS_BEACON, compileMatrix(MAT_GAIA, {
      o: '#14532d', G: '#22c55e', H: '#86efac', W: '#ffffff', D: '#15803d', S: '#785a3d', Y: '#facc15',
    }, { scale: 2 }));

    this.staticTiles.set(ITEM_ID.UNSTABLE_TESSERACT, compileMatrix(MAT_UT, {
      o: '#172554', B: '#2563eb', H: '#93c5fd', C: '#38bdf8', W: '#ffffff', D: '#1e3a8a',
    }, { scale: 2 }));

    this.staticTiles.set(ITEM_ID.DISPLAY_BOX, compileMatrix(MAT_DISPLAY_BOX, {
      o: '#2e1065', P: '#7e22ce', D: '#4c1d95', Y: '#facc15', W: '#ffffff',
      G: 'rgba(186,230,253,0.45)', g: 'rgba(56,189,248,0.18)',
    }, { scale: 2 }));

    this.staticTiles.set(ITEM_ID.DONATION_BOX, compileMatrix(MAT_DONATION_BOX, {
      o: '#261408', Y: '#f59e0b', B: '#b45309', D: '#78350f', R: '#ef4444',
    }, { scale: 2 }));

    this.staticTiles.set(ITEM_ID.MANNEQUIN, compileMatrix(MAT_MANNEQUIN, {
      o: '#261408', H: '#f3d5b5', B: '#d4a373', M: '#a47148', W: '#b57b42', w: '#784421',
    }, { scale: 2 }));

    this._buildStatic(ITEM_ID.PUNCH_JAMMER, (ctx) => this._drawJammer(ctx, '#ef4444', '#fca5a5', 'punch'));
    this._buildStatic(ITEM_ID.SIGNAL_JAMMER, (ctx) => this._drawJammer(ctx, '#94a3b8', '#e2e8f0', 'signal'));
    this._buildStatic(ITEM_ID.CHECKPOINT, (ctx) => this._drawFlag(ctx, '#ef4444', '#fca5a5', 'checkpoint'));
    this._buildStatic(ITEM_ID.PARKOUR_START, (ctx) => this._drawFlag(ctx, '#0ea5e9', '#bae6fd', 'start'));
    this._buildStatic(ITEM_ID.PARKOUR_FINISH, (ctx) => this._drawFlag(ctx, '#facc15', '#fef08a', 'finish'));

    this.checkpointActiveSprite = createOffscreen(TILE_SIZE, TILE_SIZE);
    this._drawFlag(this.checkpointActiveSprite.getContext('2d'), '#22c55e', '#bbf7d0', 'checkpoint');

    // Kilitler (Gerçek asma kilit matrisi + amblem!)
    const lockPal = (H, B, M, D, E, e) => ({ o: '#0f172a', S: '#94a3b8', H, B, M, D, E, e });
    this.staticTiles.set(ITEM_ID.SMALL_LOCK, compileMatrix(MAT_LOCK_PADLOCK, lockPal('#d6c3aa', '#9c7c58', '#785e42', '#4a3a28', '#475569', '#e2e8f0'), { scale: 2 }));
    this.staticTiles.set(ITEM_ID.BIG_LOCK, compileMatrix(MAT_LOCK_PADLOCK, lockPal('#bfdbfe', '#3b82f6', '#2563eb', '#1e3a8a', '#cbd5e1', '#ffffff'), { scale: 2 }));
    this.staticTiles.set(ITEM_ID.HUGE_LOCK, compileMatrix(MAT_LOCK_PADLOCK, lockPal('#ddd6fe', '#7c3aed', '#5b21b6', '#3b0764', '#94a3b8', '#f1f5f9'), { scale: 2 }));
    this.staticTiles.set(ITEM_ID.WORLD_LOCK, compileMatrix(MAT_LOCK_PADLOCK, lockPal('#fef08a', '#eab308', '#ca8a04', '#713f12', '#0284c7', '#22c55e'), { scale: 2 }));
    this.staticTiles.set(ITEM_ID.DIAMOND_LOCK, compileMatrix(MAT_LOCK_PADLOCK, lockPal('#cffafe', '#22d3ee', '#06b6d4', '#0e7490', '#ffffff', '#e0f2fe'), { scale: 2 }));
    this.staticTiles.set(ITEM_ID.BLUE_GEM_LOCK, compileMatrix(MAT_LOCK_PADLOCK, lockPal('#a5b4fc', '#312e81', '#1e1b4b', '#0f172a', '#a855f7', '#fef08a'), { scale: 2 }));

    // Weather Machines
    this._buildStatic(ITEM_ID.WEATHER_SUNNY, (ctx) => this._drawWeatherMachine(ctx, 'sunny'));
    this._buildStatic(ITEM_ID.WEATHER_NIGHT, (ctx) => this._drawWeatherMachine(ctx, 'night'));
    this._buildStatic(ITEM_ID.WEATHER_RAINY, (ctx) => this._drawWeatherMachine(ctx, 'rainy'));
    this._buildStatic(ITEM_ID.WEATHER_SPOOKY, (ctx) => this._drawWeatherMachine(ctx, 'spooky'));

    // 5. Piksel Matrisi Araç & Kozmetik İkonları
    this.icons.set(ITEM_ID.FIST, compileMatrix(ICON_FIST, { o: '#3d2214', H: '#ffe0c7', B: '#f2c19b', M: '#c98b63', D: '#8c5534' }, { scale: 2 }));
    this.icons.set(ITEM_ID.WRENCH, compileMatrix(ICON_WRENCH, { o: '#0f172a', S: '#94a3b8', H: '#e2e8f0', D: '#475569' }, { scale: 2 }));
    this.icons.set(ITEM_ID.MAGPLANT_REMOTE, this._createMagplantRemoteIcon());
    this.icons.set(ITEM_ID.BAN_WAND, compileMatrix(ICON_BAN_WAND, { o: '#1e1b4b', R: '#dc2626', Y: '#fde047', W: '#ffffff', P: '#a855f7', D: '#581c87' }, { scale: 2 }));

    this.icons.set(ITEM_ID.ANGEL_WINGS, compileMatrix(ICON_ANGEL_WINGS, { o: '#334155', W: '#f8fafc', H: '#ffffff', B: '#bae6fd', G: '#b45309', Y: '#fde047', w: '#e0f2fe' }, { scale: 2 }));
    this.icons.set(ITEM_ID.DEVIL_WINGS, compileMatrix(ICON_DEVIL_WINGS, { o: '#1a0505', K: '#2e0808', k: '#450a0a', R: '#dc2626', D: '#991b1b' }, { scale: 2 }));
    this.icons.set(ITEM_ID.JETPACK, this._createJetpackIcon());
    this.icons.set(ITEM_ID.MOD_CAPE, this._createCapeIcon());
    this.icons.set(ITEM_ID.GOLDEN_CROWN, compileMatrix(ICON_CROWN, { o: '#451a03', Y: '#fef08a', G: '#eab308', D: '#a16207', R: '#ef4444', B: '#38bdf8' }, { scale: 2 }));
    this.icons.set(ITEM_ID.GOLDEN_HALO, compileMatrix(ICON_HALO, { o: '#854d0e', Y: '#facc15', W: '#fef9c3' }, { scale: 2 }));
    this.icons.set(ITEM_ID.TOP_HAT, this._createTopHatIcon());
    this.icons.set(ITEM_ID.SPIKY_HAIR, this._createHairIcon('#facc15', '#854d0e', '#fef08a'));
    this.icons.set(ITEM_ID.PUNK_HAIR, this._createHairIcon('#ec4899', '#831843', '#fbcfe8'));
    this.icons.set(ITEM_ID.COOL_SHADES, this._createShadesIcon());
    this.icons.set(ITEM_ID.FOCUSED_EYES, this._createFocusedEyesIcon());
    this.icons.set(ITEM_ID.NINJA_MASK, this._createMaskIcon());
    this.icons.set(ITEM_ID.RED_HOODIE, compileMatrix(ICON_HOODIE, { o: '#450a0a', H: '#f87171', B: '#dc2626', M: '#b91c1c', D: '#7f1d1d', W: '#f8fafc' }, { scale: 2 }));
    this.icons.set(ITEM_ID.BLUE_JEANS, compileMatrix(ICON_JEANS, { o: '#0f172a', K: '#451a03', Y: '#facc15', H: '#60a5fa', B: '#2563eb', M: '#1d4ed8', D: '#1e3a8a' }, { scale: 2 }));
    this.icons.set(ITEM_ID.AIR_ROBINSONS, compileMatrix(ICON_SNEAKERS, { o: '#1e293b', H: '#f87171', B: '#dc2626', Y: '#fde047', W: '#ffffff', D: '#94a3b8' }, { scale: 2 }));
    this.icons.set(ITEM_ID.SPEED_BOOTS, compileMatrix(ICON_SNEAKERS, { o: '#083344', H: '#67e8f9', B: '#06b6d4', Y: '#fde047', W: '#e0f2fe', D: '#0e7490' }, { scale: 2 }));
    this.icons.set(ITEM_ID.RAYMAN_FIST, compileMatrix(ICON_RAYMAN_FIST, { o: '#082f49', C: '#38bdf8', W: '#e0f2fe', G: '#fde047', B: '#0284c7' }, { scale: 2 }));
    this.icons.set(ITEM_ID.PICKAXE, compileMatrix(ICON_PICKAXE, { o: '#0f172a', H: '#f8fafc', M: '#94a3b8', D: '#475569', W: '#b57b42', w: '#784421' }, { scale: 2 }));
    this.icons.set(ITEM_ID.FLAME_SCYTHE, compileMatrix(ICON_SCYTHE, { o: '#2b0909', Y: '#fef08a', F: '#f97316', R: '#dc2626', K: '#451a03', k: '#7c2d12' }, { scale: 2 }));

    // Parametrik 32×32 Hue-Shifted Blok/Farmable/Makine Sprite Üretimi (Tek Seferde Cache)
    registerParametricSprites(this, ITEMS);

    // Blok ikonları + palet çıkarıcı
    for (const key of Object.keys(ITEMS)) {
      const id = Number(key);
      if (id === ITEM_ID.AIR) continue;
      if (!this.icons.has(id)) {
        const icon = createOffscreen(TILE_SIZE, TILE_SIZE);
        const ictx = icon.getContext('2d');
        ictx.imageSmoothingEnabled = false;
        if (this.autoTileSheets.has(id)) {
          ictx.drawImage(this.autoTileSheets.get(id), 0, 0, TILE_SIZE, TILE_SIZE, 0, 0, TILE_SIZE, TILE_SIZE);
        } else if (this.staticTiles.has(id)) {
          ictx.drawImage(this.staticTiles.get(id), 0, 0);
        }
        this.icons.set(id, icon);
      }
      this._extractPalette(id, this.icons.get(id));
    }

    // 4 Aşamalı çatlak kaplamaları
    for (let stage = 0; stage < 4; stage++) this.cracks.push(this._createCrackStage(stage));

    // 5 Seviye Fasetli Gemler (Her biri 3 parıltı karesi!)
    const gemConfigs = [
      [1, { o: '#422006', H: '#fef08a', B: '#facc15', M: '#eab308', D: '#a16207', W: '#ffffff' }],
      [5, { o: '#082f49', H: '#bae6fd', B: '#38bdf8', M: '#0284c7', D: '#075985', W: '#ffffff' }],
      [10, { o: '#450a0a', H: '#fecaca', B: '#ef4444', M: '#dc2626', D: '#991b1b', W: '#ffffff' }],
      [50, { o: '#052e16', H: '#bbf7d0', B: '#22c55e', M: '#16a34a', D: '#14532d', W: '#ffffff' }],
      [100, { o: '#3b0764', H: '#e9d5ff', B: '#a855f7', M: '#9333ea', D: '#581c87', W: '#ffffff' }],
    ];
    for (const [val, pal] of gemConfigs) {
      this.gemFrames.set(val, [
        compileMatrix(MAT_GEM_F0, pal, { scale: 1 }),
        compileMatrix(MAT_GEM_F1, pal, { scale: 1 }),
        compileMatrix(MAT_GEM_F2, pal, { scale: 1 }),
      ]);
    }
    this.growtokenIcon = this._createGrowtokenSprite();
  }

  _extractPalette(itemId, canvas) {
    if (!canvas) return;
    try {
      const ctx = canvas.getContext('2d');
      const data = ctx.getImageData(4, 4, 24, 24).data;
      const colors = [];
      for (let i = 0; i < data.length; i += 28) {
        if (data[i + 3] > 180) {
          const hex = `rgb(${data[i]},${data[i + 1]},${data[i + 2]})`;
          if (!colors.includes(hex)) colors.push(hex);
          if (colors.length >= 6) break;
        }
      }
      if (colors.length > 0) this.blockPalettes.set(itemId, colors);
    } catch {
      // ignore
    }
  }

  getBlockPalette(itemId) {
    return this.blockPalettes.get(itemId) || [getItem(itemId).color || '#cbd5e1'];
  }

  /**
   * Her blok türü için 4 aşamalı Pixel-Art Ağaç (Filiz -> Fidan -> Yapraklı -> Meyveli) cache'i.
   */
  getTreeStageSprite(blockId, stageIndex) {
    if (!this.treeCache.has(blockId)) {
      const def = getItem(blockId);
      const leafBase = def.seedColor1 || def.color || '#22c55e';
      const fruitCol = def.seedColor2 || '#fde047';
      const pal = {
        o: '#1a120b',
        L: leafBase,
        H: shadeHex(leafBase, 1.25),
        B: shadeHex(leafBase, 0.92),
        M: shadeHex(leafBase, 0.72),
        T: '#8c5523',
        d: '#5c3615',
        F: fruitCol,
        W: '#ffffff',
      };
      this.treeCache.set(blockId, [
        compileMatrix(MAT_TREE_S0, pal, { scale: 2 }),
        compileMatrix(MAT_TREE_S1, pal, { scale: 2 }),
        compileMatrix(MAT_TREE_S2, pal, { scale: 2 }),
        compileMatrix(MAT_TREE_S3, pal, { scale: 2 }),
      ]);
    }
    const stages = this.treeCache.get(blockId);
    return stages[Math.max(0, Math.min(3, stageIndex))];
  }

  _buildAutoTile(itemId, drawFn) {
    const sheet = createOffscreen(TILE_SIZE * 16, TILE_SIZE);
    const ctx = sheet.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    for (let mask = 0; mask < 16; mask++) drawFn(ctx, mask * TILE_SIZE, mask);
    this.autoTileSheets.set(itemId, sheet);
  }

  _buildStatic(itemId, drawFn) {
    const c = createOffscreen(TILE_SIZE, TILE_SIZE);
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    drawFn(ctx);
    this.staticTiles.set(itemId, c);
  }

  _applyAutoTileBorders(ctx, ox, mask, outlineColor, highlightColor, shadowColor, thickness = 2) {
    const N = (mask & 1) !== 0;
    const E = (mask & 2) !== 0;
    const S = (mask & 4) !== 0;
    const W = (mask & 8) !== 0;
    const s = TILE_SIZE;

    if (!N) { ctx.fillStyle = highlightColor; ctx.fillRect(ox, thickness, s, 2); }
    if (!W) { ctx.fillStyle = highlightColor; ctx.fillRect(ox + thickness, 0, 2, s); }
    if (!S) { ctx.fillStyle = shadowColor; ctx.fillRect(ox, s - thickness - 2, s, 2); }
    if (!E) { ctx.fillStyle = shadowColor; ctx.fillRect(ox + s - thickness - 2, 0, 2, s); }

    ctx.fillStyle = outlineColor;
    if (!N) ctx.fillRect(ox, 0, s, thickness);
    if (!S) ctx.fillRect(ox, s - thickness, s, thickness);
    if (!W) ctx.fillRect(ox, 0, thickness, s);
    if (!E) ctx.fillRect(ox + s - thickness, 0, thickness, s);

    if (!N && !W) ctx.fillRect(ox + thickness, thickness, 2, 2);
    if (!N && !E) ctx.fillRect(ox + s - thickness - 2, thickness, 2, 2);
    if (!S && !W) ctx.fillRect(ox + thickness, s - thickness - 2, 2, 2);
    if (!S && !E) ctx.fillRect(ox + s - thickness - 2, s - thickness - 2, 2, 2);
  }

  _drawPatternBlock(ctx, ox, mask, base, light, dark, outline, seed) {
    const rng = createRng(seed);
    ctx.fillStyle = base;
    ctx.fillRect(ox, 0, TILE_SIZE, TILE_SIZE);
    for (let py = 0; py < TILE_SIZE; py += 2) {
      for (let px = 0; px < TILE_SIZE; px += 2) {
        const r = rng();
        if (r < 0.22) { ctx.fillStyle = light; ctx.fillRect(ox + px, py, 2, 2); }
        else if (r < 0.45) { ctx.fillStyle = dark; ctx.fillRect(ox + px, py, 2, 2); }
      }
    }
    this._applyAutoTileBorders(ctx, ox, mask, outline, light, dark, 2);
  }

  _drawMetalBlock(ctx, ox, mask, base, light, dark, outline) {
    ctx.fillStyle = base;
    ctx.fillRect(ox, 0, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = light;
    ctx.fillRect(ox + 4, 4, 24, 3);
    ctx.fillRect(ox + 4, 4, 3, 24);
    ctx.fillStyle = dark;
    ctx.fillRect(ox + 4, 25, 24, 3);
    ctx.fillRect(ox + 25, 4, 3, 24);
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    for (let i = 0; i < 6; i++) ctx.fillRect(ox + 9 + i * 2, 20 - i * 2, 3, 2);
    ctx.fillStyle = outline;
    ctx.fillRect(ox + 6, 6, 2, 2);
    ctx.fillRect(ox + 24, 6, 2, 2);
    ctx.fillRect(ox + 6, 24, 2, 2);
    ctx.fillRect(ox + 24, 24, 2, 2);
    this._applyAutoTileBorders(ctx, ox, mask, outline, light, dark, 2);
  }

  _drawObsidian(ctx, ox, mask) {
    const rng = createRng(605);
    ctx.fillStyle = '#2e0854';
    ctx.fillRect(ox, 0, TILE_SIZE, TILE_SIZE);
    for (let py = 0; py < TILE_SIZE; py += 2) {
      for (let px = 0; px < TILE_SIZE; px += 2) {
        const r = rng();
        if (r < 0.16) { ctx.fillStyle = '#6b21a8'; ctx.fillRect(ox + px, py, 2, 2); }
        else if (r < 0.34) { ctx.fillStyle = '#1b0433'; ctx.fillRect(ox + px, py, 2, 2); }
      }
    }
    ctx.fillStyle = '#c084fc';
    ctx.fillRect(ox + 8, 8, 4, 2);
    ctx.fillRect(ox + 10, 10, 4, 2);
    ctx.fillRect(ox + 18, 20, 4, 2);
    this._applyAutoTileBorders(ctx, ox, mask, '#120221', '#9333ea', '#1b0433', 2);
  }

  _drawDirt(ctx, ox, mask) {
    const rng = createRng(101);
    ctx.fillStyle = '#8b572a';
    ctx.fillRect(ox, 0, TILE_SIZE, TILE_SIZE);
    const palette = ['#7b4b22', '#9c6434', '#6d411c', '#a9703c'];
    for (let py = 0; py < TILE_SIZE; py += 2) {
      for (let px = 0; px < TILE_SIZE; px += 2) {
        if (rng() < 0.44) {
          ctx.fillStyle = palette[Math.floor(rng() * palette.length)];
          ctx.fillRect(ox + px, py, 2, 2);
        }
      }
    }
    ctx.fillStyle = '#68594c';
    ctx.fillRect(ox + 6, 8, 4, 4);
    ctx.fillRect(ox + 20, 18, 4, 2);
    ctx.fillStyle = '#b5a89a';
    ctx.fillRect(ox + 6, 8, 2, 2);
    ctx.fillRect(ox + 14, 24, 4, 2);
    this._applyAutoTileBorders(ctx, ox, mask, '#3b210e', '#c28851', '#5a3416', 2);
  }

  _drawGrass(ctx, ox, mask) {
    this._drawDirt(ctx, ox, mask);
    if ((mask & 1) === 0) {
      ctx.fillStyle = '#3da337';
      ctx.fillRect(ox, 2, TILE_SIZE, 8);
      ctx.fillStyle = '#6ce052';
      ctx.fillRect(ox, 2, TILE_SIZE, 4);
      const overhang = [12, 10, 14, 10, 12, 16, 12, 10, 14, 12, 10, 14, 12, 10, 12, 10];
      for (let i = 0; i < 16; i++) {
        const h = overhang[i];
        ctx.fillStyle = i % 2 === 0 ? '#2f822b' : '#4ec43e';
        ctx.fillRect(ox + i * 2, 6, 2, h - 6);
        ctx.fillStyle = '#472812';
        ctx.fillRect(ox + i * 2, h, 2, 2);
      }
      ctx.fillStyle = '#1d4d1a';
      ctx.fillRect(ox, 0, TILE_SIZE, 2);
    } else {
      ctx.fillStyle = '#3a8c32';
      ctx.fillRect(ox + 4, 4, 4, 4);
      ctx.fillRect(ox + 22, 12, 4, 4);
    }
  }

  _drawRock(ctx, ox, mask) {
    const rng = createRng(202);
    ctx.fillStyle = '#737d87';
    ctx.fillRect(ox, 0, TILE_SIZE, TILE_SIZE);
    const stones = [
      [2, 2, 14, 12, '#86919c'], [16, 2, 14, 14, '#66707a'],
      [2, 14, 16, 16, '#5c656e'], [18, 16, 12, 14, '#808b96'],
    ];
    for (const [x, y, w, h, col] of stones) {
      ctx.fillStyle = col;
      ctx.fillRect(ox + x, y, w, h);
      ctx.fillStyle = '#a5b0bc';
      ctx.fillRect(ox + x, y, w - 2, 2);
      ctx.fillStyle = '#434b52';
      ctx.fillRect(ox + x, y + h - 2, w, 2);
      ctx.fillRect(ox + x + w - 2, y, 2, h);
    }
    for (let i = 0; i < 18; i++) {
      const px = Math.floor(rng() * 14) * 2 + 2;
      const py = Math.floor(rng() * 14) * 2 + 2;
      ctx.fillStyle = rng() > 0.5 ? '#b3bec9' : '#434b52';
      ctx.fillRect(ox + px, py, 2, 2);
    }
    this._applyAutoTileBorders(ctx, ox, mask, '#262b30', '#b3bec9', '#434a52', 2);
  }

  _drawStoneWall(ctx, ox, mask) {
    ctx.fillStyle = '#334155';
    ctx.fillRect(ox, 0, TILE_SIZE, TILE_SIZE);
    const blocks = [
      [1, 1, 14, 9], [17, 1, 14, 9],
      [1, 11, 8, 9], [11, 11, 14, 9], [27, 11, 4, 9],
      [1, 21, 14, 10], [17, 21, 14, 10],
    ];
    for (const [x, y, w, h] of blocks) {
      ctx.fillStyle = '#64748b';
      ctx.fillRect(ox + x, y, w, h);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(ox + x, y, w, 2);
      ctx.fillStyle = '#475569';
      ctx.fillRect(ox + x, y + h - 2, w, 2);
    }
    this._applyAutoTileBorders(ctx, ox, mask, '#1e293b', '#94a3b8', '#334155', 2);
  }

  _drawLava(ctx, ox, mask, frame = 0) {
    const rng = createRng(303 + frame * 17);
    const phase = frame * 2.1;
    ctx.fillStyle = '#b8250a';
    ctx.fillRect(ox, 0, TILE_SIZE, TILE_SIZE);
    for (let py = 0; py < TILE_SIZE; py += 2) {
      for (let px = 0; px < TILE_SIZE; px += 2) {
        const wave = Math.sin(px * 0.25 + py * 0.18 + phase) + (rng() - 0.5) * 0.55;
        ctx.fillStyle = wave > 0.55 ? '#ffe659' : wave > 0.08 ? '#ff7b14' : wave > -0.4 ? '#e03e0d' : '#7a1506';
        ctx.fillRect(ox + px, py, 2, 2);
      }
    }
    // Akışkan parlak magma kabarcıkları
    ctx.fillStyle = '#fff9c4';
    ctx.fillRect(ox + ((6 + frame * 8) % 24), 6 + frame * 4, 4, 2);
    ctx.fillRect(ox + ((20 - frame * 6 + 24) % 24), 20 - frame * 2, 4, 2);
    this._applyAutoTileBorders(ctx, ox, mask, '#4a0c04', '#ffb732', '#7a1606', 2);
  }

  _drawWoodBlock(ctx, ox, mask) {
    ctx.fillStyle = '#b3773c';
    ctx.fillRect(ox, 0, TILE_SIZE, TILE_SIZE);
    for (let row = 0; row < 4; row++) {
      const y = row * 8;
      ctx.fillStyle = row % 2 === 0 ? '#be8244' : '#a66b32';
      ctx.fillRect(ox, y, TILE_SIZE, 8);
      ctx.fillStyle = '#d89f62';
      ctx.fillRect(ox, y + 1, TILE_SIZE, 1);
      ctx.fillStyle = '#663c16';
      ctx.fillRect(ox, y + 7, TILE_SIZE, 1);
    }
    ctx.fillStyle = '#663c16';
    ctx.fillRect(ox + 16, 0, 2, 8);
    ctx.fillRect(ox + 8, 8, 2, 8);
    ctx.fillRect(ox + 22, 16, 2, 8);
    ctx.fillRect(ox + 12, 24, 2, 8);
    this._applyAutoTileBorders(ctx, ox, mask, '#45260c', '#deb076', '#734419', 2);
  }

  _drawBarnBlock(ctx, ox, mask) {
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(ox, 0, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = '#b91c1c';
    for (let x = 2; x < TILE_SIZE; x += 8) ctx.fillRect(ox + x, 0, 6, TILE_SIZE);
    ctx.fillStyle = '#f8fafc';
    for (let i = 4; i < 28; i += 2) {
      ctx.fillRect(ox + i, i, 2, 2);
      ctx.fillRect(ox + 30 - i, i, 2, 2);
    }
    this._applyAutoTileBorders(ctx, ox, mask, '#450a0a', '#f8fafc', '#7f1d1d', 2);
  }

  _drawSandstone(ctx, ox, mask) {
    ctx.fillStyle = '#d97706';
    ctx.fillRect(ox, 0, TILE_SIZE, TILE_SIZE);
    for (let y = 0; y < TILE_SIZE; y += 6) {
      ctx.fillStyle = y % 12 === 0 ? '#f59e0b' : '#b45309';
      ctx.fillRect(ox, y, TILE_SIZE, 3);
    }
    this._applyAutoTileBorders(ctx, ox, mask, '#78350f', '#fde68a', '#92400e', 2);
  }

  _drawBrick(ctx, ox, mask) {
    ctx.fillStyle = '#c4beb3';
    ctx.fillRect(ox, 0, TILE_SIZE, TILE_SIZE);
    const rows = [{ y: 0, offset: 0 }, { y: 8, offset: 8 }, { y: 16, offset: 0 }, { y: 24, offset: 8 }];
    for (const r of rows) {
      for (let bx = -8; bx < TILE_SIZE; bx += 16) {
        const x0 = Math.max(0, bx + r.offset);
        const x1 = Math.min(TILE_SIZE, bx + r.offset + 14);
        if (x1 <= x0) continue;
        const w = x1 - x0;
        ctx.fillStyle = (bx + r.y) % 32 === 0 ? '#b84735' : '#a63c2c';
        ctx.fillRect(ox + x0, r.y + 1, w, 6);
        ctx.fillStyle = '#d46350';
        ctx.fillRect(ox + x0, r.y + 1, w, 2);
        ctx.fillStyle = '#78261a';
        ctx.fillRect(ox + x0, r.y + 6, w, 1);
      }
    }
    this._applyAutoTileBorders(ctx, ox, mask, '#4d1911', '#e07a67', '#6e2318', 2);
  }

  _drawGlassPane(ctx, ox, mask) {
    ctx.fillStyle = 'rgba(155, 232, 255, 0.36)';
    ctx.fillRect(ox, 0, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    for (let i = 0; i < 8; i++) ctx.fillRect(ox + 6 + i * 2, 18 - i * 2, 2, 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.48)';
    for (let i = 0; i < 5; i++) ctx.fillRect(ox + 16 + i * 2, 24 - i * 2, 2, 2);
    this._applyAutoTileBorders(ctx, ox, mask, '#4799b8', 'rgba(255,255,255,0.85)', 'rgba(71,153,184,0.6)', 2);
  }

  _drawIce(ctx, ox, mask) {
    ctx.fillStyle = '#93d5f8';
    ctx.fillRect(ox, 0, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(ox + 4, 4, 16, 4);
    ctx.fillRect(ox + 6, 8, 8, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ox + 5, 5, 10, 2);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(ox + 12, 18, 14, 6);
    this._applyAutoTileBorders(ctx, ox, mask, '#0284c7', '#ffffff', '#0ea5e9', 2);
  }

  _drawCrystalBlock(ctx, ox, mask) {
    ctx.fillStyle = 'rgba(139, 92, 246, 0.74)';
    ctx.fillRect(ox, 0, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.72)';
    ctx.fillRect(ox + 4, 12, 16, 16);
    ctx.fillStyle = '#e9d5ff';
    ctx.fillRect(ox + 5, 5, 10, 6);
    ctx.fillStyle = '#bae6fd';
    ctx.fillRect(ox + 18, 16, 7, 7);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ox + 6, 6, 4, 3);
    ctx.fillRect(ox + 19, 17, 3, 3);
    ctx.fillStyle = '#5b21b6';
    ctx.fillRect(ox + 14, 14, 4, 4);
    this._applyAutoTileBorders(ctx, ox, mask, '#3b0764', '#f3e8ff', '#4c1d95', 2);
  }

  _drawNeonBlock(ctx, ox, mask) {
    ctx.fillStyle = '#1e1b4b';
    ctx.fillRect(ox, 0, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = '#d946ef';
    ctx.fillRect(ox + 4, 4, 24, 24);
    ctx.fillStyle = '#22d3ee';
    ctx.fillRect(ox + 8, 8, 16, 16);
    ctx.fillStyle = '#fdf4ff';
    ctx.fillRect(ox + 12, 12, 8, 8);
    this._applyAutoTileBorders(ctx, ox, mask, '#701a75', '#f0abfc', '#0891b2', 2);
  }

  _drawCaveBg(ctx) {
    const rng = createRng(404);
    ctx.fillStyle = '#473426';
    ctx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);
    const shades = ['#3f2e21', '#523c2c', '#38281c', '#5c4433'];
    for (let py = 0; py < TILE_SIZE; py += 2) {
      for (let px = 0; px < TILE_SIZE; px += 2) {
        if (rng() < 0.45) {
          ctx.fillStyle = shades[Math.floor(rng() * shades.length)];
          ctx.fillRect(px, py, 2, 2);
        }
      }
    }
    ctx.fillStyle = '#2d1f16';
    ctx.fillRect(0, 14, TILE_SIZE, 2);
    ctx.fillRect(14, 0, 2, 14);
    ctx.fillRect(24, 16, 2, 16);
  }

  _drawWoodBg(ctx) {
    ctx.fillStyle = '#694320';
    ctx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);
    for (let y = 0; y < TILE_SIZE; y += 8) {
      ctx.fillStyle = (y / 8) % 2 === 0 ? '#734a24' : '#5e3b1b';
      ctx.fillRect(0, y, TILE_SIZE, 7);
      ctx.fillStyle = '#422810';
      ctx.fillRect(0, y + 7, TILE_SIZE, 1);
    }
  }

  _drawRedBrickBg(ctx) {
    ctx.fillStyle = '#5c2119';
    ctx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);
    for (let y = 0; y < TILE_SIZE; y += 8) {
      const off = (y / 8) % 2 === 0 ? 0 : 8;
      for (let x = -8; x < TILE_SIZE; x += 16) {
        ctx.fillStyle = '#7c2d23';
        ctx.fillRect(Math.max(0, x + off), y + 1, 14, 6);
      }
    }
  }

  _drawStoneBg(ctx) {
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = '#475569';
    ctx.fillRect(2, 2, 12, 12);
    ctx.fillRect(18, 2, 12, 12);
    ctx.fillRect(2, 18, 12, 12);
    ctx.fillRect(18, 18, 12, 12);
  }

  _drawCheckerBg(ctx) {
    for (let y = 0; y < TILE_SIZE; y += 8) {
      for (let x = 0; x < TILE_SIZE; x += 8) {
        ctx.fillStyle = ((x + y) / 8) % 2 === 0 ? '#cbd5e1' : '#334155';
        ctx.fillRect(x, y, 8, 8);
      }
    }
  }

  _drawBedrock(ctx) {
    const rng = createRng(505);
    ctx.fillStyle = '#272b33';
    ctx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);
    for (let py = 2; py < TILE_SIZE - 2; py += 2) {
      for (let px = 2; px < TILE_SIZE - 2; px += 2) {
        const r = rng();
        ctx.fillStyle = r < 0.35 ? '#1b1e24' : r < 0.7 ? '#363c47' : '#4b5261';
        ctx.fillRect(px, py, 2, 2);
      }
    }
    ctx.strokeStyle = '#111317';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, TILE_SIZE - 2, TILE_SIZE - 2);
    ctx.fillStyle = '#646e82';
    ctx.fillRect(4, 4, 4, 4);
    ctx.fillRect(24, 4, 4, 4);
    ctx.fillRect(4, 24, 4, 4);
    ctx.fillRect(24, 24, 4, 4);
  }

  _drawWoodPlatform(ctx) {
    ctx.fillStyle = '#3b210e';
    ctx.fillRect(0, 0, TILE_SIZE, 10);
    ctx.fillStyle = '#c48647';
    ctx.fillRect(2, 2, TILE_SIZE - 4, 6);
    ctx.fillStyle = '#e7b072';
    ctx.fillRect(2, 2, TILE_SIZE - 4, 2);
    ctx.fillStyle = '#75471c';
    ctx.fillRect(4, 10, 4, 4);
    ctx.fillRect(24, 10, 4, 4);
    ctx.fillStyle = '#3b210e';
    ctx.fillRect(4, 14, 4, 2);
    ctx.fillRect(24, 14, 4, 2);
  }

  _drawCloudBlock(ctx) {
    ctx.fillStyle = '#60a5fa';
    ctx.fillRect(2, 9, 28, 10);
    ctx.fillStyle = '#bae6fd';
    ctx.fillRect(3, 6, 26, 11);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(5, 2, 22, 11);
    ctx.fillRect(9, 0, 14, 5);
  }

  _drawWindow(ctx) {
    ctx.fillStyle = '#4a2a0f';
    ctx.fillRect(2, 2, 28, 28);
    ctx.fillStyle = '#925a28';
    ctx.fillRect(4, 4, 24, 24);
    ctx.fillStyle = 'rgba(125, 211, 252, 0.62)';
    ctx.fillRect(6, 6, 20, 20);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillRect(8, 8, 4, 2);
    ctx.fillRect(8, 10, 2, 4);
    ctx.fillStyle = '#784421';
    ctx.fillRect(15, 4, 2, 24);
    ctx.fillRect(4, 15, 24, 2);
  }

  _drawWater(ctx, frame = 0) {
    ctx.fillStyle = 'rgba(14, 145, 194, 0.62)';
    ctx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.fillRect(0, 0, TILE_SIZE, 6);
    const shift = frame * 6;
    ctx.fillStyle = 'rgba(224, 242, 254, 0.88)';
    ctx.fillRect((2 + shift) % 24, 3, 10, 2);
    ctx.fillRect((16 + shift) % 24, 14, 8, 2);
    ctx.fillRect((8 + shift) % 24, 25, 10, 2);
  }

  _drawPortcullis(ctx) {
    ctx.fillStyle = '#1e293b';
    for (let x = 2; x < 30; x += 7) ctx.fillRect(x, 0, 3, 32);
    ctx.fillRect(0, 6, 32, 3);
    ctx.fillRect(0, 20, 32, 3);
    ctx.fillStyle = '#94a3b8';
    for (let x = 3; x < 30; x += 7) ctx.fillRect(x, 0, 1, 32);
  }

  _drawFence(ctx) {
    ctx.fillStyle = '#4a2a0f';
    ctx.fillRect(4, 10, 6, 22);
    ctx.fillRect(22, 10, 6, 22);
    ctx.fillRect(0, 15, 32, 4);
    ctx.fillRect(0, 24, 32, 4);
    ctx.fillStyle = '#c48647';
    ctx.fillRect(5, 11, 4, 20);
    ctx.fillRect(23, 11, 4, 20);
    ctx.fillRect(0, 16, 32, 2);
    ctx.fillRect(0, 25, 32, 2);
  }

  _drawSugarCane(ctx) {
    ctx.fillStyle = '#14532d';
    ctx.fillRect(6, 4, 6, 28);
    ctx.fillRect(14, 2, 6, 30);
    ctx.fillRect(21, 6, 6, 26);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(7, 5, 4, 26);
    ctx.fillRect(15, 3, 4, 28);
    ctx.fillRect(22, 7, 4, 24);
    ctx.fillStyle = '#bbf7d0';
    ctx.fillRect(8, 5, 2, 26);
    ctx.fillRect(16, 3, 2, 28);
    ctx.fillRect(23, 7, 2, 24);
  }

  _drawJammer(ctx, accent, hi, kind) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(3, 6, 26, 25);
    ctx.fillStyle = '#334155';
    ctx.fillRect(5, 8, 22, 21);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(15, 1, 2, 6);
    ctx.fillStyle = accent;
    ctx.fillRect(13, 0, 6, 3);
    ctx.fillStyle = '#020617';
    ctx.fillRect(7, 10, 18, 15);
    if (kind === 'punch') {
      ctx.fillStyle = '#f5c69e';
      ctx.fillRect(12, 14, 8, 7);
      ctx.fillStyle = '#ef4444';
      for (let i = 0; i < 11; i++) ctx.fillRect(10 + i, 12 + i, 2, 2);
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2;
      ctx.strokeRect(9, 12, 14, 11);
    } else {
      ctx.fillStyle = '#10b981';
      ctx.fillRect(15, 19, 2, 4);
      ctx.fillStyle = hi;
      ctx.fillRect(12, 15, 8, 2);
      ctx.fillRect(10, 12, 12, 2);
      ctx.fillStyle = '#34d399';
      ctx.fillRect(14, 17, 4, 2);
    }
  }

  _drawFlag(ctx, color, hi, kind) {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(5, 2, 4, 30);
    ctx.fillRect(2, 29, 10, 3);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(6, 2, 2, 28);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(5, 0, 4, 3);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(9, 3, 20, 15);
    if (kind === 'finish') {
      for (let y = 0; y < 3; y++) {
        for (let x = 0; x < 4; x++) {
          ctx.fillStyle = (x + y) % 2 === 0 ? '#ffffff' : '#0f172a';
          ctx.fillRect(10 + x * 4, 4 + y * 4, 4, 4);
        }
      }
      ctx.fillStyle = '#facc15';
      ctx.fillRect(9, 3, 20, 2);
    } else {
      ctx.fillStyle = color;
      ctx.fillRect(10, 4, 18, 13);
      ctx.fillStyle = hi;
      ctx.fillRect(10, 4, 18, 3);
      ctx.fillStyle = '#ffffff';
      if (kind === 'start') {
        ctx.fillRect(14, 7, 2, 7);
        ctx.fillRect(16, 8, 2, 5);
        ctx.fillRect(18, 9, 2, 3);
        ctx.fillRect(20, 10, 2, 1);
      } else {
        ctx.fillRect(14, 10, 3, 2);
        ctx.fillRect(16, 11, 2, 2);
        ctx.fillRect(18, 9, 2, 3);
        ctx.fillRect(20, 7, 2, 3);
      }
    }
  }

  _drawWeatherMachine(ctx, type) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(2, 2, 28, 28);
    ctx.fillStyle = '#475569';
    ctx.fillRect(4, 4, 24, 24);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(4, 4, 24, 2);
    const bgMap = { sunny: '#38bdf8', night: '#1e1b4b', rainy: '#334155', spooky: '#3b0764' };
    ctx.fillStyle = bgMap[type] || '#38bdf8';
    ctx.fillRect(6, 6, 20, 14);
    if (type === 'sunny') {
      ctx.fillStyle = '#facc15';
      ctx.fillRect(12, 9, 8, 8);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(14, 11, 4, 4);
    } else if (type === 'night') {
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(12, 9, 7, 7);
      ctx.fillStyle = '#1e1b4b';
      ctx.fillRect(15, 9, 5, 5);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(8, 8, 2, 2);
      ctx.fillRect(22, 14, 2, 2);
    } else if (type === 'rainy') {
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(9, 8, 14, 5);
      ctx.fillRect(12, 6, 8, 3);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(11, 15, 2, 4);
      ctx.fillRect(16, 14, 2, 4);
      ctx.fillRect(21, 15, 2, 4);
    } else {
      ctx.fillStyle = '#fb923c';
      ctx.fillRect(11, 8, 10, 9);
      ctx.fillStyle = '#1e1b4b';
      ctx.fillRect(13, 10, 2, 2);
      ctx.fillRect(17, 10, 2, 2);
      ctx.fillRect(14, 14, 4, 2);
    }
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(7, 22, 4, 3);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(14, 22, 4, 3);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(21, 22, 4, 3);
  }

  _createMagplantRemoteIcon() {
    const c = createOffscreen(TILE_SIZE, TILE_SIZE);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#facc15';
    ctx.fillRect(14, 1, 4, 4);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(7, 5, 18, 25);
    ctx.fillStyle = '#475569';
    ctx.fillRect(9, 7, 14, 21);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(11, 9, 10, 7);
    ctx.fillStyle = '#bbf7d0';
    ctx.fillRect(12, 10, 4, 2);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(11, 19, 4, 3);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(17, 19, 4, 3);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(11, 24, 10, 2);
    return c;
  }

  _createJetpackIcon() {
    const c = createOffscreen(TILE_SIZE, TILE_SIZE);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(4, 4, 10, 20);
    ctx.fillRect(18, 4, 10, 20);
    ctx.fillRect(13, 10, 6, 6);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(6, 6, 6, 16);
    ctx.fillRect(20, 6, 6, 16);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(6, 10, 6, 3);
    ctx.fillRect(20, 10, 6, 3);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(6, 24, 6, 6);
    ctx.fillRect(20, 24, 6, 6);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(8, 25, 2, 4);
    ctx.fillRect(22, 25, 2, 4);
    return c;
  }

  _createCapeIcon() {
    const c = createOffscreen(TILE_SIZE, TILE_SIZE);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#2e1065';
    ctx.fillRect(5, 4, 22, 24);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(6, 5, 20, 22);
    ctx.fillStyle = '#7c3aed';
    ctx.fillRect(8, 7, 16, 18);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(13, 11, 6, 6);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(15, 13, 2, 2);
    return c;
  }

  _createTopHatIcon() {
    const c = createOffscreen(TILE_SIZE, TILE_SIZE);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#020617';
    ctx.fillRect(7, 4, 18, 18);
    ctx.fillRect(2, 19, 28, 6);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(9, 6, 14, 14);
    ctx.fillStyle = '#475569';
    ctx.fillRect(10, 7, 4, 10);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(9, 17, 14, 3);
    return c;
  }

  _createHairIcon(main, dark, hi) {
    const c = createOffscreen(TILE_SIZE, TILE_SIZE);
    const ctx = c.getContext('2d');
    ctx.fillStyle = dark;
    ctx.fillRect(4, 11, 24, 13);
    ctx.fillStyle = main;
    ctx.fillRect(6, 12, 20, 10);
    ctx.fillRect(5, 6, 6, 8);
    ctx.fillRect(13, 3, 6, 11);
    ctx.fillRect(21, 7, 6, 8);
    ctx.fillStyle = hi;
    ctx.fillRect(7, 8, 3, 4);
    ctx.fillRect(15, 5, 2, 5);
    return c;
  }

  _createShadesIcon() {
    const c = createOffscreen(TILE_SIZE, TILE_SIZE);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#020617';
    ctx.fillRect(3, 11, 11, 9);
    ctx.fillRect(18, 11, 11, 9);
    ctx.fillRect(14, 13, 4, 3);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(5, 13, 4, 3);
    ctx.fillRect(20, 13, 4, 3);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(6, 13, 2, 1);
    ctx.fillRect(21, 13, 2, 1);
    return c;
  }

  _createFocusedEyesIcon() {
    const c = createOffscreen(TILE_SIZE, TILE_SIZE);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#450a0a';
    ctx.fillRect(3, 10, 11, 11);
    ctx.fillRect(18, 10, 11, 11);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(5, 12, 7, 7);
    ctx.fillRect(20, 12, 7, 7);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(7, 14, 3, 3);
    ctx.fillRect(22, 14, 3, 3);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(8, 14, 1, 1);
    ctx.fillRect(23, 14, 1, 1);
    return c;
  }

  _createMaskIcon() {
    const c = createOffscreen(TILE_SIZE, TILE_SIZE);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#020617';
    ctx.fillRect(5, 7, 22, 19);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(7, 9, 18, 15);
    ctx.fillStyle = '#f5c69e';
    ctx.fillRect(9, 13, 14, 5);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(5, 10, 22, 3);
    return c;
  }

  _createGrowtokenSprite() {
    const c = createOffscreen(16, 16);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#713f12';
    ctx.fillRect(3, 1, 10, 14);
    ctx.fillRect(1, 3, 14, 10);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(4, 2, 8, 12);
    ctx.fillRect(2, 4, 12, 8);
    ctx.fillStyle = '#fef9c3';
    ctx.fillRect(5, 4, 6, 2);
    ctx.fillStyle = '#a16207';
    ctx.fillRect(6, 6, 4, 5);
    return c;
  }

  _createSeedSprite(seedDef) {
    const c1 = seedDef.seedColor1 || '#8b5a2b';
    const c2 = seedDef.seedColor2 || '#ffffff';
    return compileMatrix(
      MAT_SEED,
      {
        o: '#1a120b',
        G: '#4ade80',
        A: c1,
        H: shadeHex(c1, 1.3),
        D: shadeHex(c1, 0.72),
        B: c2,
      },
      { scale: 2 }
    );
  }

  _createCrackStage(stage) {
    const c = createOffscreen(TILE_SIZE, TILE_SIZE);
    const ctx = c.getContext('2d');
    ctx.fillStyle = 'rgba(15, 10, 10, 0.85)';
    const lines = [
      [[14, 14, 4, 2], [16, 16, 2, 4], [12, 12, 2, 2]],
      [[10, 10, 4, 2], [18, 12, 4, 2], [14, 18, 2, 6], [8, 16, 4, 2]],
      [[6, 6, 4, 2], [20, 6, 4, 2], [22, 14, 6, 2], [6, 22, 6, 2], [18, 22, 4, 4]],
      [[2, 2, 4, 4], [26, 4, 4, 4], [4, 26, 6, 4], [22, 24, 6, 4], [12, 4, 4, 4], [24, 18, 4, 4]],
    ];
    for (let s = 0; s <= stage; s++) {
      for (const [x, y, w, h] of lines[s]) ctx.fillRect(x, y, w, h);
    }
    return c;
  }

  getTileSprite(itemId, mask = 0, animFrame = 0) {
    if (this.animatedAutoTiles.has(itemId)) {
      const frames = this.animatedAutoTiles.get(itemId);
      const sheet = frames[animFrame % frames.length];
      return { image: sheet, sx: (mask & 15) * TILE_SIZE, sy: 0, sw: TILE_SIZE, sh: TILE_SIZE };
    }
    if (this.autoTileSheets.has(itemId)) {
      return {
        image: this.autoTileSheets.get(itemId),
        sx: (mask & 15) * TILE_SIZE,
        sy: 0,
        sw: TILE_SIZE,
        sh: TILE_SIZE,
      };
    }
    if (this.animatedStaticTiles.has(itemId)) {
      const frames = this.animatedStaticTiles.get(itemId);
      const img = frames[animFrame % frames.length];
      return { image: img, sx: 0, sy: 0, sw: TILE_SIZE, sh: TILE_SIZE };
    }
    if (this.staticTiles.has(itemId)) {
      return { image: this.staticTiles.get(itemId), sx: 0, sy: 0, sw: TILE_SIZE, sh: TILE_SIZE };
    }
    return null;
  }

  getCrackSprite(ratio) {
    if (ratio <= 0) return null;
    return this.cracks[Math.min(3, Math.floor(ratio * 4))];
  }

  getGemSprite(value, frame = 0) {
    const frames = this.gemFrames.get(value) || this.gemFrames.get(1);
    return frames[frame % frames.length];
  }

  getIconCanvas(itemId) {
    if (isSeedId(itemId)) {
      if (!this.seedIcons.has(itemId)) {
        this.seedIcons.set(itemId, this._createSeedSprite(getItem(itemId)));
      }
      return this.seedIcons.get(itemId);
    }
    return this.icons.get(itemId) || null;
  }
}
