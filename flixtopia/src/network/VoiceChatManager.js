import { TILE_SIZE } from '../core/Constants.js';

const ICE_CONFIG = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

export class VoiceChatManager {
  constructor(game) {
    this.game = game;
    this.enabled = false;
    this.muted = false;
    this.pushToTalk = false; // false = Açık Mikrofon, true = Bas-Konuş (V)
    this.pttHeld = false;
    this.proximityEnabled = true; // Yakınlık bazlı ses seviyesi
    this.speakerVolume = 0.85;
    this.loopbackTest = false;

    this.localStream = null;
    this.audioCtx = null;
    this.analyser = null;
    this.analyserData = null;
    this.micLevel = 0; // 0..1
    this.isSpeaking = false;
    this._lastSentSpeaking = false;

    // peerId -> { pc, audioEl }
    this.peers = new Map();
    this._loopbackAudio = null;

    this._bindPTT();
  }

  _bindPTT() {
    window.addEventListener('keydown', (e) => {
      if (e.code === 'KeyV' && !this.game.input.isInputLocked()) {
        if (!this.pttHeld) {
          this.pttHeld = true;
          this._syncTrackEnabled();
        }
      }
    });
    window.addEventListener('keyup', (e) => {
      if (e.code === 'KeyV') {
        this.pttHeld = false;
        this._syncTrackEnabled();
      }
    });
    window.addEventListener('blur', () => {
      this.pttHeld = false;
      this._syncTrackEnabled();
    });
  }

  async enable() {
    if (this.enabled) return true;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      this.game.chat.addSystem('Tarayıcın mikrofon / WebRTC sesli sohbeti desteklemiyor.', 'error');
      return false;
    }

    try {
      this.localStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      });

      const AC = window.AudioContext || window.webkitAudioContext;
      this.audioCtx = new AC();
      const src = this.audioCtx.createMediaStreamSource(this.localStream);
      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyserData = new Uint8Array(this.analyser.frequencyBinCount);
      src.connect(this.analyser);

      this.enabled = true;
      this._syncTrackEnabled();

      // Online isek odadaki tüm mevcut oyuncularla WebRTC ses bağlantısı kur
      if (this.game.net && this.game.net.connected) {
        for (const peerId of this.game.net.remotePlayers.keys()) {
          this.initiatePeer(peerId);
        }
        this.game.net.sendVoiceState(false, true);
      }

      this.game.chat.addSystem(
        this.pushToTalk
          ? 'Sesli sohbet açıldı! Konuşmak için V tuşuna basılı tut.'
          : 'Sesli sohbet açıldı! (Açık Mikrofon modu)',
        'success'
      );
      this.game.updateOnlineUI();
      return true;
    } catch (err) {
      this.game.chat.addSystem('Mikrofon izni alınamadı! Tarayıcı adres çubuğundan mikrofon izni verin.', 'error');
      return false;
    }
  }

  disable() {
    this.enabled = false;
    this.isSpeaking = false;
    this.micLevel = 0;
    this.setLoopbackTest(false);
    this.closeAllPeers();

    if (this.localStream) {
      for (const t of this.localStream.getTracks()) t.stop();
      this.localStream = null;
    }
    if (this.audioCtx) {
      this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
      this.analyser = null;
    }
    if (this.game.player) this.game.player.isSpeaking = false;
    if (this.game.net && this.game.net.connected) {
      this.game.net.sendVoiceState(false, false);
    }
    this.game.updateOnlineUI();
  }

  toggleMute() {
    this.muted = !this.muted;
    this._syncTrackEnabled();
    this.game.updateOnlineUI();
  }

  setPushToTalk(val) {
    this.pushToTalk = Boolean(val);
    this._syncTrackEnabled();
    this.game.updateOnlineUI();
  }

  setLoopbackTest(on) {
    this.loopbackTest = Boolean(on);
    if (this._loopbackAudio) {
      this._loopbackAudio.pause();
      this._loopbackAudio.srcObject = null;
      this._loopbackAudio = null;
    }
    if (this.loopbackTest && this.localStream) {
      const el = document.createElement('audio');
      el.srcObject = this.localStream;
      el.volume = Math.min(0.65, this.speakerVolume);
      el.play().catch(() => {});
      this._loopbackAudio = el;
    }
  }

  _syncTrackEnabled() {
    if (!this.localStream) return;
    const allow = this.enabled && !this.muted && (!this.pushToTalk || this.pttHeld);
    for (const track of this.localStream.getAudioTracks()) {
      track.enabled = allow;
    }
  }

  _createPeer(peerId) {
    this.removePeer(peerId);
    const pc = new RTCPeerConnection(ICE_CONFIG);
    const audioEl = document.createElement('audio');
    audioEl.autoplay = true;
    audioEl.playsInline = true;
    audioEl.volume = this.speakerVolume;

    if (this.localStream) {
      for (const track of this.localStream.getTracks()) {
        pc.addTrack(track, this.localStream);
      }
    }

    pc.onicecandidate = (e) => {
      if (e.candidate && this.game.net) {
        this.game.net.sendRtcSignal('rtc_ice', peerId, e.candidate);
      }
    };

    pc.ontrack = (e) => {
      if (e.streams && e.streams[0]) {
        audioEl.srcObject = e.streams[0];
        audioEl.play().catch(() => {});
      }
    };

    const entry = { pc, audioEl };
    this.peers.set(peerId, entry);
    return entry;
  }

  async initiatePeer(peerId) {
    if (!this.enabled || !this.game.net?.connected) return;
    try {
      const { pc } = this._createPeer(peerId);
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      this.game.net.sendRtcSignal('rtc_offer', peerId, offer);
    } catch {
      // ignore peer failure
    }
  }

  async handleOffer(fromId, offer) {
    if (!this.game.net?.connected) return;
    try {
      const { pc } = this._createPeer(fromId);
      await pc.setRemoteDescription(new RTCSessionDescription(offer));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      this.game.net.sendRtcSignal('rtc_answer', fromId, answer);
    } catch {
      // ignore
    }
  }

  async handleAnswer(fromId, answer) {
    const entry = this.peers.get(fromId);
    if (!entry) return;
    try {
      await entry.pc.setRemoteDescription(new RTCSessionDescription(answer));
    } catch {
      // ignore
    }
  }

  async handleIce(fromId, candidate) {
    const entry = this.peers.get(fromId);
    if (!entry) return;
    try {
      await entry.pc.addIceCandidate(new RTCIceCandidate(candidate));
    } catch {
      // ignore
    }
  }

  removePeer(peerId) {
    const entry = this.peers.get(peerId);
    if (!entry) return;
    try {
      entry.pc.close();
      entry.audioEl.pause();
      entry.audioEl.srcObject = null;
    } catch {
      // ignore
    }
    this.peers.delete(peerId);
  }

  closeAllPeers() {
    for (const id of Array.from(this.peers.keys())) {
      this.removePeer(id);
    }
  }

  update() {
    // 1. Lokal mikrofon seviyesi & Konuşuyor göstergesi
    if (this.enabled && this.analyser && this.analyserData) {
      const allow = !this.muted && (!this.pushToTalk || this.pttHeld);
      if (allow) {
        this.analyser.getByteTimeDomainData(this.analyserData);
        let sum = 0;
        for (let i = 0; i < this.analyserData.length; i++) {
          const v = (this.analyserData[i] - 128) / 128;
          sum += v * v;
        }
        const rms = Math.sqrt(sum / this.analyserData.length);
        this.micLevel = Math.min(1, rms * 5.2);
        this.isSpeaking = this.micLevel > 0.08;
      } else {
        this.micLevel = 0;
        this.isSpeaking = false;
      }
    } else {
      this.micLevel = 0;
      this.isSpeaking = false;
    }

    if (this.game.player) {
      this.game.player.isSpeaking = this.isSpeaking;
    }

    if (this.isSpeaking !== this._lastSentSpeaking) {
      this._lastSentSpeaking = this.isSpeaking;
      if (this.game.net && this.game.net.connected) {
        this.game.net.sendVoiceState(this.isSpeaking, this.enabled);
      }
    }

    // 2. Uzak oyuncular için Yakınlık Sesi (Proximity Voice) mesafe hesaplaması
    if (this.peers.size > 0 && this.game.player && this.game.net) {
      const pc = this.game.player.getCenter();
      for (const [peerId, entry] of this.peers.entries()) {
        const rp = this.game.net.remotePlayers.get(peerId);
        if (!rp) continue;
        if (!this.proximityEnabled) {
          entry.audioEl.volume = this.speakerVolume;
        } else {
          const distTiles = Math.hypot(rp.x + rp.w / 2 - pc.x, rp.y + rp.h / 2 - pc.y) / TILE_SIZE;
          const atten = distTiles <= 6 ? 1 : Math.max(0, 1 - (distTiles - 6) / 16);
          entry.audioEl.volume = Math.max(0, Math.min(1, this.speakerVolume * atten));
        }
      }
    }
  }
}
