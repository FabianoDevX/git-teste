// Game constants
const ROAD_WIDTH = 10;
const SEGMENT_LENGTH = 10; // Length of a single road segment
const RUMBLE_LENGTH = 3; // Number of segments for rumble strips

// Game constants
const DRAW_DISTANCE = 200; // Number of segments to draw in front of the camera

// Basic Three.js Scene Setup
let scene, camera, renderer, playerCar, roadMesh, treeInstances;
const keyboard = {};
let track = [];
const dummy = new THREE.Object3D();
let playerX = 0; // Player's horizontal position
let position = 0; // Player's position along the track

function init() {
    // Scene
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x87ceeb); // Sky blue background

    // Camera
    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.y = 5; // Raised camera position

    // Renderer
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    document.body.appendChild(renderer.domElement);

    // Road Geometry
    const roadGeometry = new THREE.BufferGeometry();
    const vertices = new Float32Array(DRAW_DISTANCE * 2 * 3 * 3); // 2 triangles per segment, 3 vertices per triangle
    roadGeometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
    const colors = new Float32Array(DRAW_DISTANCE * 2 * 3 * 3);
    roadGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const roadMaterial = new THREE.MeshBasicMaterial({ vertexColors: true });
    roadMesh = new THREE.Mesh(roadGeometry, roadMaterial);
    scene.add(roadMesh);

    // Build the track
    buildTrack();

    // Scenery
    const treeGeometry = new THREE.BoxGeometry(1, 5, 1);
    const treeMaterial = new THREE.MeshBasicMaterial({ color: 0x228b22 });
    treeInstances = new THREE.InstancedMesh(treeGeometry, treeMaterial, DRAW_DISTANCE);
    scene.add(treeInstances);

    // Player Car
    const carGeometry = new THREE.BoxGeometry(2, 0.5, 1);
    const carMaterial = new THREE.MeshBasicMaterial({ color: 0xff0000 });
    playerCar = new THREE.Mesh(carGeometry, carMaterial);
    playerCar.position.y = 0.5;
    playerCar.position.z = 4; // Position it relative to the camera
    scene.add(playerCar);

    // Handle window resizing
    window.addEventListener('resize', onWindowResize, false);

    // Keyboard controls
    window.addEventListener('keydown', (e) => { keyboard[e.key] = true; });
    window.addEventListener('keyup', (e) => { keyboard[e.key] = false; });

    // Start the animation loop
    animate();
}

function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

function addSegment(curve, y) {
    const startZ = track.length * SEGMENT_LENGTH;
    track.push({
        start: startZ,
        end: startZ + SEGMENT_LENGTH,
        curve: curve,
        y: y,
        scenery: [],
    });
}

function buildTrack() {
    addSegment(0, 0);
    addSegment(0, 0);
    addSegment(2, 0); // Gentle right curve
    addSegment(2, 0);
    addSegment(0, 20); // Hill up
    addSegment(0, 20);
    addSegment(-2, 0); // Gentle left curve
    addSegment(-2, 0);
    addSegment(0, -20); // Hill down
    addSegment(0, -20);
    // Add more segments to make the track longer
    for(let i = 0; i < 500; i++) {
        const curve = i > 300 && i < 400 ? 2 : (i > 100 && i < 200 ? -2 : 0);
        const y = i > 150 && i < 250 ? 30 : 0;
        addSegment(curve, y);
        if (i % 20 === 0) { // Add scenery every 20 segments
            track[track.length - 1].scenery.push({
                type: 'tree',
                position: { x: (Math.random() > 0.5 ? 1 : -1) * (ROAD_WIDTH + 5), y: 0, z: 0 }
            });
        }
    }
    // Make the track loop
    for(let i = 0; i < DRAW_DISTANCE; i++) {
        track[track.length - 1 - i].curve = track[i].curve;
        track[track.length - 1 - i].y = track[i].y;
    }
}

function createQuad(vertices, colors, vIndex, cIndex, p1, p2, p3, p4, color) {
    vertices[vIndex++] = p1.x; vertices[vIndex++] = p1.y; vertices[vIndex++] = p1.z;
    vertices[vIndex++] = p2.x; vertices[vIndex++] = p2.y; vertices[vIndex++] = p2.z;
    vertices[vIndex++] = p3.x; vertices[vIndex++] = p3.y; vertices[vIndex++] = p3.z;

    vertices[vIndex++] = p3.x; vertices[vIndex++] = p3.y; vertices[vIndex++] = p3.z;
    vertices[vIndex++] = p2.x; vertices[vIndex++] = p2.y; vertices[vIndex++] = p2.z;
    vertices[vIndex++] = p4.x; vertices[vIndex++] = p4.y; vertices[vIndex++] = p4.z;

    for (let i = 0; i < 6; i++) {
        colors[cIndex++] = color.r;
        colors[cIndex++] = color.g;
        colors[cIndex++] = color.b;
    }
    return [vIndex, cIndex];
}

function animate() {
    requestAnimationFrame(animate);

    position += 200; // Game speed

    const baseSegmentIndex = Math.floor(position / SEGMENT_LENGTH) % track.length;

    const vertices = roadMesh.geometry.attributes.position.array;
    const colors = roadMesh.geometry.attributes.color.array;
    let vIndex = 0;
    let cIndex = 0;
    let treeIndex = 0;

    let x = 0;
    let dx = 0;

    for (let n = 0; n < DRAW_DISTANCE; n++) {
        const currentSegmentIndex = (baseSegmentIndex + n) % track.length;
        const nextSegmentIndex = (baseSegmentIndex + n + 1) % track.length;

        const currentSegment = track[currentSegmentIndex];
        const nextSegment = track[nextSegmentIndex];

        dx += currentSegment.curve;

        const p1z = currentSegment.start - position;
        const p2z = nextSegment.start - position;

        const p1y = currentSegment.y;
        const p2y = nextSegment.y;

        const p1x = x;
        const p2x = x + dx;

        const grassColor = { r: 0.1, g: 0.5, b: 0.1 };
        const rumbleColor = Math.floor(currentSegmentIndex / RUMBLE_LENGTH) % 2 ? {r:1,g:1,b:1} : {r:0.5,g:0.5,b:0.5};
        const roadColor = {r: 0.2, g: 0.2, b: 0.2};

        // Draw Grass
        let p1 = {x: -5000, y: p1y, z: p1z};
        let p2 = {x: 5000, y: p1y, z: p1z};
        let p3 = {x: -5000, y: p2y, z: p2z};
        let p4 = {x: 5000, y: p2y, z: p2z};
        [vIndex, cIndex] = createQuad(vertices, colors, vIndex, cIndex, p1, p2, p3, p4, grassColor);

        // Draw Rumble
        p1 = {x: p1x - ROAD_WIDTH, y: p1y, z: p1z};
        p2 = {x: p1x - ROAD_WIDTH * 1.2, y: p1y, z: p1z};
        p3 = {x: p2x - ROAD_WIDTH, y: p2y, z: p2z};
        p4 = {x: p2x - ROAD_WIDTH * 1.2, y: p2y, z: p2z};
        [vIndex, cIndex] = createQuad(vertices, colors, vIndex, cIndex, p1, p2, p3, p4, rumbleColor);

        // Draw Road
        p1 = {x: p1x - ROAD_WIDTH, y: p1y, z: p1z};
        p2 = {x: p1x + ROAD_WIDTH, y: p1y, z: p1z};
        p3 = {x: p2x - ROAD_WIDTH, y: p2y, z: p2z};
        p4 = {x: p2x + ROAD_WIDTH, y: p2y, z: p2z};
        [vIndex, cIndex] = createQuad(vertices, colors, vIndex, cIndex, p1, p2, p3, p4, roadColor);

        // Scenery
        for (const scenery of currentSegment.scenery) {
            if (treeIndex < DRAW_DISTANCE) {
                dummy.position.set(p1x + scenery.position.x, p1y + scenery.position.y, p1z + scenery.position.z);
                dummy.updateMatrix();
                treeInstances.setMatrixAt(treeIndex++, dummy.matrix);
            }
        }

        x += dx;
    }

    treeInstances.instanceMatrix.needsUpdate = true;
    roadMesh.geometry.attributes.position.needsUpdate = true;
    roadMesh.geometry.attributes.color.needsUpdate = true;

    // Drive the car
    const speed = 10;
    if (keyboard['ArrowLeft']) playerX -= speed;
    if (keyboard['ArrowRight']) playerX += speed;
    playerCar.position.x = playerX;

    // Position the camera
    camera.position.z = -100; // Look ahead
    camera.position.x = playerX;

    renderer.render(scene, camera);
}

init();
