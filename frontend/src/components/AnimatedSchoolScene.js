import { useEffect, useRef } from 'react';
import * as THREE from 'three';

const AnimatedSchoolScene = () => {
    const canvasRef = useRef(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return undefined;

        const context = canvas.getContext('webgl2', { alpha: true, antialias: true })
            || canvas.getContext('webgl', { alpha: true, antialias: true });
        if (!context) return undefined;

        const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
        renderer.setClearColor(0x000000, 0);

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 80);
        camera.position.set(0, 0, 10);
        scene.add(new THREE.AmbientLight(0xffffff, 1.8));

        const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
        keyLight.position.set(-4, 6, 8);
        scene.add(keyLight);

        const fillLight = new THREE.PointLight(0xa78bfa, 24, 30);
        fillLight.position.set(4, -2, 5);
        scene.add(fillLight);

        const floatingObjects = [];
        const makeMaterial = (color, opacity = 0.82) => new THREE.MeshStandardMaterial({
            color,
            metalness: 0.18,
            roughness: 0.3,
            transparent: opacity < 1,
            opacity,
        });

        const addFloatingObject = (object, x, y, z, speed, phase, tilt) => {
            object.position.set(x, y, z);
            object.rotation.set(tilt, tilt * 0.65, tilt * 0.4);
            scene.add(object);
            floatingObjects.push({ object, x, y, z, speed, phase, tilt });
        };

        const addBook = (x, y, z, scale, color, phase) => {
            const book = new THREE.Group();
            const cover = new THREE.Mesh(new THREE.BoxGeometry(1, 1.3, 0.12), makeMaterial(color));
            const pages = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.19, 0.065), makeMaterial(0xfaf8ff));
            pages.position.z = 0.075;

            const title = new THREE.Mesh(
                new THREE.BoxGeometry(0.42, 0.035, 0.012),
                makeMaterial(0xffffff, 0.68)
            );
            title.position.set(0, 0.24, 0.145);
            book.add(cover, pages, title);
            book.scale.setScalar(scale);
            addFloatingObject(book, x, y, z, 0.7, phase, 0.12);
        };

        addBook(-4.6, 1.55, -1.8, 0.76, 0x9b7be8, 0.4);
        addBook(4.55, -1.35, -2.5, 0.7, 0x6da9d8, 1.8);
        addBook(-2.9, -2.45, -3.2, 0.46, 0xe9b86a, 2.6);

        const ring = new THREE.Mesh(
            new THREE.TorusGeometry(0.58, 0.085, 18, 72),
            makeMaterial(0xc5a7ff, 0.72)
        );
        addFloatingObject(ring, 3.65, 1.65, -1.1, 0.48, 0.7, 0.38);

        const crystal = new THREE.Mesh(
            new THREE.IcosahedronGeometry(0.52, 1),
            makeMaterial(0x8bc4e8, 0.74)
        );
        addFloatingObject(crystal, -3.65, -1.25, -1.6, 0.62, 2.2, 0.2);

        const orb = new THREE.Mesh(
            new THREE.SphereGeometry(0.31, 24, 18),
            makeMaterial(0xe9b86a, 0.76)
        );
        addFloatingObject(orb, 2.6, -2.5, -2, 0.8, 1.1, 0.1);

        const particleCount = 100;
        const particlePositions = new Float32Array(particleCount * 3);
        for (let i = 0; i < particleCount; i += 1) {
            particlePositions[i * 3] = (Math.random() - 0.5) * 13;
            particlePositions[i * 3 + 1] = (Math.random() - 0.5) * 8;
            particlePositions[i * 3 + 2] = -4 - Math.random() * 5;
        }
        const particleGeometry = new THREE.BufferGeometry();
        particleGeometry.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
        const particles = new THREE.Points(
            particleGeometry,
            new THREE.PointsMaterial({ color: 0xb9a6e8, size: 0.035, transparent: true, opacity: 0.6 })
        );
        scene.add(particles);

        const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const pointer = { x: 0, y: 0 };
        const cameraTarget = { x: 0, y: 0 };
        let frameId;
        let elapsed = 0;

        const resize = () => {
            const width = canvas.clientWidth || window.innerWidth;
            const height = canvas.clientHeight || window.innerHeight;
            renderer.setSize(width, height, false);
            camera.aspect = width / height;
            camera.position.z = camera.aspect < 0.75 ? 12.5 : 10;
            camera.updateProjectionMatrix();
            if (prefersReducedMotion) renderer.render(scene, camera);
        };

        const onPointerMove = (event) => {
            const bounds = canvas.getBoundingClientRect();
            cameraTarget.x = ((event.clientX - bounds.left) / bounds.width - 0.5) * 2;
            cameraTarget.y = ((event.clientY - bounds.top) / bounds.height - 0.5) * -2;
        };

        const animate = () => {
            frameId = window.requestAnimationFrame(animate);
            elapsed += 0.01;

            floatingObjects.forEach(({ object, x, y, z, speed, phase, tilt }) => {
                object.position.y = y + Math.sin(elapsed * speed + phase) * 0.17;
                object.rotation.x = tilt + Math.sin(elapsed * speed * 0.7 + phase) * 0.1;
                object.rotation.y += 0.0025 * speed;
                object.position.x = x + Math.sin(elapsed * speed * 0.35 + phase) * 0.08;
                object.position.z = z;
            });

            particles.rotation.y = Math.sin(elapsed * 0.12) * 0.035;
            camera.position.x += (pointer.x * 0.16 - camera.position.x) * 0.025;
            camera.position.y += (pointer.y * 0.12 - camera.position.y) * 0.025;
            camera.lookAt(0, 0, 0);
            renderer.render(scene, camera);
        };

        resize();
        window.addEventListener('resize', resize);
        if (!prefersReducedMotion) {
            window.addEventListener('pointermove', onPointerMove, { passive: true });
            animate();
        }

        return () => {
            window.cancelAnimationFrame(frameId);
            window.removeEventListener('resize', resize);
            window.removeEventListener('pointermove', onPointerMove);
            scene.traverse((object) => {
                if (object.geometry) object.geometry.dispose();
                if (object.material) {
                    const materials = Array.isArray(object.material) ? object.material : [object.material];
                    materials.forEach((material) => material.dispose());
                }
            });
            renderer.dispose();
        };
    }, []);

    return <canvas ref={canvasRef} className="school-scene-canvas" aria-hidden="true" />;
};

export default AnimatedSchoolScene;
