uniform vec4 response;
uniform sampler2D cutouts;
const vec2 plateSize=vec2(1672.,941.);

vec2 unrotate(vec2 p, vec2 pivot, float a){
 float s=sin(a), c=cos(a);
 return pivot+mat2(c,-s,s,c)*(p-pivot);
}

// Distance to the tapered nib or barrel in plate pixels.
float penDistance(vec2 p,vec2 a,vec2 b,float ra,float rb){
 vec2 axis=b-a;
 float t=clamp(dot(p-a,axis)/dot(axis,axis),0.,1.);
 return length(p-a-axis*t)-mix(ra,rb,t);
}

vec4 material(vec2 st,vec2 sampleAt){
 // The plate already contains the pen. Move its entire footprint in
 // one lookup so even filtered edge pixels never blend with a second pen.
 if(kind==1. && setID==5. && response.y>0.){
   vec2 pos=st*plateSize;
   if(pos.x>1140. && pos.x<1390. && pos.y>705. && pos.y<810.){
     vec2 joint=vec2(1223.,769.);
     float d=min(penDistance(pos,vec2(1162.,779.),joint,2.,12.),
                 penDistance(pos,joint,vec2(1354.,741.),16.,14.));
     // Keep the transition wider than 1.5 times the travel distance
     // so the inverse map stays monotone through the outer band.
     sampleAt-=vec2(.8,3.9)*response.y*(1.-smoothstep(6.,15.,d))/plateSize;
   }
 }
 vec4 base=texture2D(image,sampleAt,-.53);
 if(kind!=1. || st.y>1. || st.y<0. || st.x>1. || st.x<0.)return base;
 vec2 p=st*plateSize;
 vec2 q=p;
 vec3 channel=vec3(0.);
 float shade=.19,light=1.;
 if(setID==3. && response.x>.0001 && p.x>820. && p.y>671.){
   // One rigid silhouette, including the socket and the entire handle.
   channel.r=1.;
   q=unrotate(p,vec2(1546.,923.),.019*response.x);
 }else if(setID==5. && abs(response.z)>.0001 && p.x>500. && p.x<775. && p.y<510.){
   // Partition in the gaps between leaves. No pointer-dependent UV field.
   channel.b=1.;
   vec2 pivot=p.y<136.?vec2(536.,32.):(p.y<223. || (p.y<248. && p.x>610.))?vec2(597.,149.):
              p.y<302.?vec2(566.,237.):p.y<389.?vec2(599.,308.):vec2(551.,404.);
   if(p.x>672.)pivot=vec2(688.,59.);
   float swing=response.z;
   float delay=clamp((pivot.y-30.)*.00044,0.,.18);
   float age=max(0.,abs(swing)-delay);
   float a=sign(swing)*.091*sin(5.3*age)*exp(-2.35*age)*(1.-smoothstep(1.25,1.65,abs(swing)));
   q=unrotate(p,pivot,a);
   light+=a*1.7;
   shade=.48;
 }else if(setID==5. && response.w>.0001 && p.x>600. && p.x<730. && p.y>629. && p.y<690.){
   channel.b=1.;
   float bend=smoothstep(629.,731.,p.x)*response.w;
   q+=vec2(1.4,10.)*bend;
   light+=.29*bend;
   shade=.63;
 }else return base;

 // Uncover the stationary contact shadow only where the prop has moved.
 // Sample the whole translated silhouette, including its new outer edge.
 vec2 uv=q/plateSize;
 float old=dot(texture2D(cutouts,st).rgb,channel);
 float body=dot(texture2D(cutouts,uv).rgb,channel);
 vec3 moved=texture2D(image,uv,-.53).rgb;
 float uncovered=max(0.,old-body);
 if(channel.r>.5){
   base.rgb=mix(base.rgb,vec3(.046,.032,.021),uncovered);
 }else base.rgb*=1.-(1.-shade)*uncovered;
 base.rgb=mix(base.rgb,moved*light,body);
 return base;
}
