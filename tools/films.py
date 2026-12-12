"""Cut the two films from rendered browser frames and original WAV mixes."""
import subprocess as sp
from pathlib import Path
import sys

output = Path(sys.argv[1]) if len(sys.argv)>1 else Path('../release')
output.mkdir(parents=True, exist_ok=True)

def title(name, start, end, y, size, face="italic", x="(w-tw)*.5", color="fff6df"):
    fade = f"min(1,min((t-{start})/.65,({end}-t)/.6))"
    return (f"drawtext=fontfile=assets/{face}.ttf:text='{name}':x={x}:y={y}:fontsize={size}"
            f":fontcolor=0x{color}:shadowx=1:shadowy=2:shadowcolor=black@0.54"
            f":alpha='max(0,{fade})'")

def encode(folder, sound, name, fps, duration, filters):
    assert (Path('../'+folder)/('%04d.jpg' % (414 if fps==10 else 559))).exists()
    sp.run(['ffmpeg','-y','-v','error','-filter_threads','2','-threads','2','-framerate',str(fps),
            '-i','../'+folder+'/%04d.jpg','-i','../'+sound+'.wav','-t',str(duration),
            '-vf',','.join(['format=yuv420p','tpad=stop_mode=clone:stop_duration=5','framerate=fps=24:scene=7']+filters),
            '-c:v','libx264','-threads','2','-crf','17','-preset','veryfast','-pix_fmt','yuv420p',
            '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
            '-c:a','aac','-b:a','192k','-movflags','+faststart',str(output/('Still-South-'+name+'.mp4'))],check=True)

if len(sys.argv)<3 or 'trailer' in sys.argv:
    encode('feature','trailer','Trailer',10,45,[
       'crop=1280:640:0:40','fade=t=in:st=0:d=1.1',
       title('Four missing photographs.',.8,5.25,493,49),
       title('On the back, a few words in her hand.',14.42,20.25,491,46),
       title('“Hold the Cross in the window.”',20.55,25.9,493,47),
       title('“Walk until it doubles.”',29.98,35.94,493,47),
       'fade=t=out:st=38.3:d=2.4:color=0x17181b',
       title('Still',39.95,45,'(h-th)*.455',136,'serif','w*.5-tw-39'),
       title('South',39.95,45,'(h-th)*.455',136,'italic','w*.5-12'),
       title('A    P H O T O G R A P H I C    J O U R N E Y',40.65,45,405,18,'sans',color='e9be83'),
       'fade=t=out:st=44.34:d=0.66'])
if len(sys.argv)<3 or 'demo' in sys.argv:
    encode('play','demo','Walkthrough',8,70,['fade=t=in:st=0:d=0.32','fade=t=out:st=69.48:d=0.52'])

