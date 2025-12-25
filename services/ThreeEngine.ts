
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { AppMode, CVState, ParticleData } from '../types';
import { COLORS, PARTICLE_CONFIG } from '../constants';

export class ThreeEngine {
  private container: HTMLDivElement;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private composer: THREE.EffectComposer;
  private clock: THREE.Clock;
  private mainGroup: THREE.Group;
  private mode: AppMode = AppMode.TREE;
  private cvState: CVState = { handDetected: false, palmPosition: { x: 0, y: 0 }, gesture: 'NONE' };
  
  private particles: { obj: THREE.Object3D, data: ParticleData }[] = [];
  private dust: THREE.Points;
  private focusTarget: number | null = null;
  private candyCaneTexture: THREE.Texture;

  constructor(container: HTMLDivElement) {
    this.container = container;
    this.scene = new THREE.Scene();
    this.clock = new THREE.Clock();
    
    // Renderer
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(window.devicePixelRatio);
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.toneMapping = THREE.ReinhardToneMapping;
    this.renderer.toneMappingExposure = 2.2;
    container.appendChild(this.renderer.domElement);

    // Camera
    this.camera = new THREE.PerspectiveCamera(45, container.clientWidth / container.clientHeight, 0.1, 1000);
    this.camera.position.set(0, 2, 50);

    // Main Group
    this.mainGroup = new THREE.Group();
    this.scene.add(this.mainGroup);

    // Environment
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;

    // Post-Processing
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    
    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(container.clientWidth, container.clientHeight),
      0.45, // strength
      0.4,  // radius
      0.7   // threshold
    );
    this.composer.addPass(bloomPass);

    this.initLights();
    this.candyCaneTexture = this.createCandyCaneTexture();
    this.initParticles();
    this.initDust();
    this.initPhotos();

    window.addEventListener('resize', this.onResize);
    window.addEventListener('ADD_PHOTO', this.onAddPhoto as any);

    this.animate();
  }

  private initLights() {
    this.scene.add(new THREE.AmbientLight(0xffffff, 0.6));
    
    const pointLight = new THREE.PointLight(0xffaa44, 2);
    pointLight.position.set(0, 5, 0);
    this.scene.add(pointLight);

    const spotGold = new THREE.SpotLight(new THREE.Color(COLORS.GOLD), 1200);
    spotGold.position.set(30, 40, 40);
    spotGold.angle = Math.PI / 6;
    spotGold.penumbra = 0.5;
    this.scene.add(spotGold);

    const spotBlue = new THREE.SpotLight(0x4488ff, 600);
    spotBlue.position.set(-30, 20, -30);
    spotBlue.angle = Math.PI / 4;
    this.scene.add(spotBlue);
  }

  private createCandyCaneTexture(): THREE.Texture {
    const canvas = document.createElement('canvas');
    canvas.width = 128; canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = '#ff0000';
    ctx.lineWidth = 15;
    for (let i = -128; i < 256; i += 30) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 128, 128);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 1);
    return tex;
  }

  private initParticles() {
    const boxGeo = new THREE.BoxGeometry(1, 1, 1);
    const sphereGeo = new THREE.SphereGeometry(0.5, 16, 16);
    const goldMat = new THREE.MeshStandardMaterial({ color: COLORS.GOLD, metalness: 0.9, roughness: 0.1 });
    const greenMat = new THREE.MeshStandardMaterial({ color: COLORS.DEEP_GREEN, metalness: 0.2, roughness: 0.8 });
    const redMat = new THREE.MeshPhysicalMaterial({ color: COLORS.RED, clearcoat: 1.0, clearcoatRoughness: 0.1, metalness: 0.5 });

    for (let i = 0; i < PARTICLE_CONFIG.MAIN_COUNT; i++) {
      const typeNum = Math.random();
      const type = typeNum > 0.4 ? 'BOX' : (typeNum > 0.15 ? 'SPHERE' : 'CANDY');
      let obj: THREE.Object3D;
      
      if (type === 'BOX') {
        obj = new THREE.Mesh(boxGeo, Math.random() > 0.5 ? goldMat : greenMat);
      } else if (type === 'SPHERE') {
        obj = new THREE.Mesh(sphereGeo, Math.random() > 0.3 ? redMat : goldMat);
      } else {
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(0, 0.8, 0),
          new THREE.Vector3(0.3, 1.1, 0),
          new THREE.Vector3(0.5, 1.0, 0),
        ]);
        const tubeGeo = new THREE.TubeGeometry(curve, 10, 0.12, 8, false);
        obj = new THREE.Mesh(tubeGeo, new THREE.MeshStandardMaterial({ map: this.candyCaneTexture }));
      }

      const pData: ParticleData = {
        id: Math.random().toString(),
        type: type as any,
        targetPosition: new THREE.Vector3(),
        targetRotation: new THREE.Euler(Math.random() * Math.PI, Math.random() * Math.PI, 0),
        targetScale: new THREE.Vector3(1, 1, 1),
        randomVelocity: new THREE.Vector3(
          (Math.random() - 0.5) * 0.04,
          (Math.random() - 0.5) * 0.04,
          (Math.random() - 0.5) * 0.04
        )
      };

      obj.position.set((Math.random() - 0.5) * 100, (Math.random() - 0.5) * 100, (Math.random() - 0.5) * 100);
      this.mainGroup.add(obj);
      this.particles.push({ obj, data: pData });
    }
  }

  private initDust() {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(PARTICLE_CONFIG.DUST_COUNT * 3);
    for (let i = 0; i < PARTICLE_CONFIG.DUST_COUNT * 3; i++) {
      pos[i] = (Math.random() - 0.5) * 120;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.dust = new THREE.Points(geo, new THREE.PointsMaterial({ color: COLORS.CREAM, size: 0.08, transparent: true, opacity: 0.4 }));
    this.scene.add(this.dust);
  }

  private initPhotos() {
    const canvas = document.createElement('canvas');
    canvas.width = 512; canvas.height = 512;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#050505'; ctx.fillRect(0,0,512,512);
    ctx.strokeStyle = COLORS.GOLD; ctx.lineWidth = 30; ctx.strokeRect(0,0,512,512);
    ctx.fillStyle = COLORS.GOLD; ctx.font = '700 48px Cinzel'; ctx.textAlign = 'center';
    ctx.fillText('JOYEUX NOEL', 256, 260);
    ctx.font = '24px Cinzel';
    ctx.fillText('HOLIDAY 2024', 256, 310);
    
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.addPhotoToScene(tex);
  }

  public addPhotoToScene = (texture: THREE.Texture) => {
    const photoGroup = new THREE.Group();
    const photoGeo = new THREE.BoxGeometry(5.2, 5.2, 0.25);
    const frameMat = new THREE.MeshStandardMaterial({ color: COLORS.GOLD, metalness: 0.95, roughness: 0.05 });
    const photoMat = new THREE.MeshStandardMaterial({ map: texture, metalness: 0.1, roughness: 0.9 });
    
    const frame = new THREE.Mesh(photoGeo, frameMat);
    const front = new THREE.Mesh(new THREE.PlaneGeometry(4.7, 4.7), photoMat);
    front.position.z = 0.13;
    photoGroup.add(frame, front);
    
    const pData: ParticleData = {
      id: Math.random().toString(),
      type: 'PHOTO',
      targetPosition: new THREE.Vector3(),
      targetRotation: new THREE.Euler(),
      targetScale: new THREE.Vector3(1, 1, 1),
      randomVelocity: new THREE.Vector3((Math.random() - 0.5) * 0.02, (Math.random() - 0.5) * 0.02, 0.01),
      texture
    };

    photoGroup.position.set((Math.random() - 0.5) * 60, (Math.random() - 0.5) * 60, (Math.random() - 0.5) * 60);
    this.mainGroup.add(photoGroup);
    this.particles.push({ obj: photoGroup, data: pData });
    
    if (this.focusTarget === null || this.mode === AppMode.FOCUS) {
        this.focusTarget = this.particles.length - 1;
    }
  };

  private onAddPhoto = (e: CustomEvent<{ texture: THREE.Texture }>) => {
    this.addPhotoToScene(e.detail.texture);
  };

  public setMode(mode: AppMode) {
    this.mode = mode;
    if (mode === AppMode.FOCUS) {
      const photos = this.particles.map((p, i) => p.data.type === 'PHOTO' ? i : -1).filter(i => i !== -1);
      if (photos.length > 0) {
          // If focus target is invalid or not a photo, pick one
          if (this.focusTarget === null || this.particles[this.focusTarget].data.type !== 'PHOTO') {
            this.focusTarget = photos[Math.floor(Math.random() * photos.length)];
          }
      }
    }
  }

  public updateCV(state: CVState) {
    this.cvState = state;
  }

  private updateTargets() {
    const time = this.clock.getElapsedTime();
    const count = this.particles.length;

    this.particles.forEach((p, i) => {
      const { obj, data } = p;
      const t = i / count;

      if (this.mode === AppMode.TREE) {
        const heightFactor = t;
        const radius = PARTICLE_CONFIG.MAX_TREE_RADIUS * (1 - heightFactor);
        const angle = heightFactor * Math.PI * 50 + time * 0.1;
        data.targetPosition.set(
          Math.cos(angle) * radius,
          heightFactor * PARTICLE_CONFIG.MAX_TREE_HEIGHT - 20,
          Math.sin(angle) * radius
        );
        data.targetRotation.set(0, angle, 0);
        data.targetScale.set(1, 1, 1);
      } 
      else if (this.mode === AppMode.SCATTER) {
        const radius = 10 + 15 * t;
        const phi = Math.acos(-1 + (2 * i) / count);
        const theta = Math.sqrt(count * Math.PI) * phi + time * 0.05;
        
        data.targetPosition.set(
          Math.sin(phi) * Math.cos(theta) * radius,
          Math.sin(phi) * Math.sin(theta) * radius,
          Math.cos(phi) * radius
        );
        
        // Dynamic rotation in scatter mode
        data.targetRotation.x += data.randomVelocity.x;
        data.targetRotation.y += data.randomVelocity.y;
        data.targetScale.set(1, 1, 1);
      }
      else if (this.mode === AppMode.FOCUS) {
        if (i === this.focusTarget) {
          data.targetPosition.set(0, 2, 35);
          data.targetRotation.set(0, 0, 0);
          data.targetScale.set(4.5, 4.5, 4.5);
        } else {
          const angle = t * Math.PI * 2 + time * 0.1;
          const r = 45;
          data.targetPosition.set(Math.cos(angle) * r, Math.sin(angle) * r, -15);
          data.targetScale.set(0.4, 0.4, 0.4);
          data.targetRotation.x += 0.01;
        }
      }

      obj.position.lerp(data.targetPosition, 0.06);
      obj.scale.lerp(data.targetScale, 0.06);
      obj.quaternion.slerp(new THREE.Quaternion().setFromEuler(data.targetRotation), 0.06);
    });
  }

  private animate = () => {
    requestAnimationFrame(this.animate);
    const dt = this.clock.getDelta();
    
    // Smooth Palm Interaction: Landmark 9 map to mainGroup rotation
    if (this.cvState.handDetected) {
      const targetRY = -this.cvState.palmPosition.x * Math.PI * 0.8;
      const targetRX = this.cvState.palmPosition.y * Math.PI * 0.3;
      this.mainGroup.rotation.y = THREE.MathUtils.lerp(this.mainGroup.rotation.y, targetRY, 0.08);
      this.mainGroup.rotation.x = THREE.MathUtils.lerp(this.mainGroup.rotation.x, targetRX, 0.08);
    } else {
      this.mainGroup.rotation.y += dt * 0.15;
    }

    this.updateTargets();
    
    if (this.dust) {
        this.dust.rotation.y += dt * 0.03;
        this.dust.position.y = Math.sin(this.clock.elapsedTime * 0.4) * 3;
    }

    this.composer.render();
  };

  private onResize = () => {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.composer.setSize(w, h);
  };

  public dispose() {
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('ADD_PHOTO', this.onAddPhoto as any);
    this.renderer.dispose();
    this.composer.dispose();
  }
}
