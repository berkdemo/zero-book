/**
 * Air between the eye and the land. Thick on the ground and thin above it, in the colour of the horizon,
 * and warmer the nearer one looks to the sun. After https://iquilezles.org/articles/fog/
 * It takes the place of the fog of three.js, so every material that had fog has this one.
 */

import * as THREE from "three";

/** Clear air starts after this many metres: the ground around the bench stays as it is. */
export const AIR_FROM_M = 20;
/** At this much more height the air has lost about two thirds of what it holds. */
export const AIR_HEIGHT_M = 60;
/** In clear air about two thirds of the colour of a thing is gone at this distance. */
export const CLEAR_M = 4200;

/** Share of the air's colour in something `distanceM` away, for a level look from the ground. The shader below does the same. */
export function airShare(distanceM: number, nearM = AIR_FROM_M, farM = CLEAR_M): number {
  return 1 - Math.exp(-Math.max(0, distanceM - nearM) / farM);
}

/** `way` from the eye, `sun` toward the sun, `warm` its colour. Shared with the painted ridges. */
export const SUN_AIR_GLSL = /* glsl */ `
vec3 zbSunAir(vec3 air, vec3 way, vec3 sun, vec3 warm) {
  float toward = pow(max(dot(way, sun), 0.0), 6.0) * 0.6;
  float light = dot(air, vec3(0.2126, 0.7152, 0.0722));
  return mix(air, warm / max(1e-4, dot(warm, vec3(0.2126, 0.7152, 0.0722))) * light * 1.25, toward);
}`;

const C = THREE.ShaderChunk;
C.fog_pars_vertex = /* glsl */ `#ifdef USE_FOG
	varying vec3 vAirWay;
#endif`;
C.fog_vertex = /* glsl */ `#ifdef USE_FOG
	// A camera only turns and moves, so the other way round is its transpose.
	vAirWay = mvPosition.xyz * mat3( viewMatrix );
#endif`;
C.fog_pars_fragment = /* glsl */ `#ifdef USE_FOG
	uniform vec3 fogColor;
	varying vec3 vAirWay;
	uniform float fogNear;
	uniform float fogFar;
	${SUN_AIR_GLSL}
#endif`;
C.fog_fragment = /* glsl */ `#ifdef USE_FOG
	{
		float airD = length( vAirWay );
		vec3 airWay = vAirWay / max( airD, 1e-3 );
		float airDepth = max( 0.0, airD - fogNear ) / fogFar;
		// fogNear at zero is a closed day: the same thick air at every height.
		if ( fogNear > 0.0 ) {
			float rise = clamp( vAirWay.y / ${AIR_HEIGHT_M.toFixed(1)}, - 3.0, 20.0 );
			airDepth *= abs( rise ) < 0.01 ? 1.0 : ( 1.0 - exp( - rise ) ) / rise;
		}
		vec3 airColor = fogColor;
		// Lit materials know the sun: it is the first lamp of the scene.
		#if defined( STANDARD ) && ( NUM_DIR_LIGHTS > 0 )
			if ( fogNear > 0.0 ) airColor = zbSunAir( fogColor, airWay, directionalLights[ 0 ].direction * mat3( viewMatrix ), directionalLights[ 0 ].color );
		#endif
		gl_FragColor.rgb = mix( gl_FragColor.rgb, airColor, 1.0 - exp( - airDepth ) );
	}
#endif`;
