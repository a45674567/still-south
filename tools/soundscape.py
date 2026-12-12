"""
Still South | The four exposures
A small procedural foley stage, instrument bank and stereo mix for the game.
Regenerate with python3 tools/soundscape.py [--films]. No samples are read.
"""
import json, subprocess, sys
from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve, resample_poly
from scipy.io.wavfile import write

ROOT = Path(__file__).resolve().parents[1]
R = 32000
rng = np.random.default_rng(6929)
rand = rng.uniform
TAU = 2*np.pi


def axis(n):
    return np.arange(round(n*R))/R


def silence(n):
    return np.zeros((round(n*R), 2))


def env(t, att=.005, rel=.025):
    # Smooth attack/release; att, rel in seconds
    a = np.minimum(np.minimum(t/att, (t[-1]-t)/rel), 1)
    return .5-.5*np.cos(np.pi*a)


def und(t, s):
    # Smooth non-repeating modulator of approximate period s
    w = np.arange(0, t[-1]+s, s*.5)
    return np.interp(t, w, rand(-1, 1, len(w)))


def osc(freq):
    return np.sin(np.cumsum(freq)*(TAU/R))


def noise(t, lo, hi, poles=2):
    a = sosfilt(butter(poles, [lo,hi], 'bandpass', fs=R,output='sos'), rng.standard_normal(len(t)))
    return a/np.std(a)


def stereo(x,p):
    return np.column_stack((x*np.sqrt(1-p), x*np.sqrt(1+p)))


def add(dst, start, x, gain=1, pan=0):
    i = round(start*R)
    if x.ndim == 1:
        x = stereo(x,pan)
    x = x[max(0,-i):max(0,len(dst)-i)]
    i = max(i,0)
    dst[i:i+len(x)] += x*gain


def norm(x,rms):
    return x*(rms/max(1e-12,np.sqrt(np.mean(x*x))))


def peak(x,h=1):
    return x*(h/np.max(np.abs(x)))


def space(x, span, wet, rolloff=3000):
    # Diffuse tail with an ITD-varying set of discrete early reflections
    z = np.zeros_like(x)
    t = axis(span)
    for c in range(2):
        impulse = noise(t, 150, rolloff, 3)*np.exp(-6.9*t/span)*env(t,.075,.2)
        impulse[t < .018] = 0
        impulse /= np.linalg.norm(impulse)
        for dt, v in zip([.031,.048,.089,.151],[.38,-.26,.22,.13]):
            impulse[round((dt+rand(-.002,.002))*R)] += v
        z[:,c] = fftconvolve(x[:,c]*.68+x[:,1-c]*.32,impulse)[:len(x)]
    return x+norm(z, np.sqrt(np.mean(x*x))*wet)


def loop(x,overlap=1.3):
    k = round(overlap*R)
    a = np.linspace(0,np.pi/2,k)[:,None]
    x[-k:] = x[-k:]*np.cos(a) + x[:k]*np.sin(a)
    return x[k:]


def sandwind(duration,gale=False):
    t = axis(duration+1.3)
    w = und(t, 4)
    # distant wind passing over the rim, near blades rubbing against each other
    body = noise(t,58,185)*(.38+.20*w)
    l = []
    for i in range(2):
        v = und(t,1.8)*.23 + .52 + .24*w
        h = noise(t,120,520)*.41 + noise(t,285,1180)*.14 + noise(t,1400,3900)*.045
        h *= 1+.20*und(t,.34)+.11*und(t,.06)
        if gale:
            h += noise(t,330+i*30,380+i*30,3)*.24+noise(t,70,150)*.47
            h += noise(t,750,1190,4)*.1
        l.append(body + v*h)
    x = np.array(l).T
    for k in range(int(duration*4)):
        u = axis(rand(.12,.65))
        r = noise(u,rand(550,1400),rand(2700,6500))
        add(x,rand(0,duration+1), r*env(u,.1,.28)*(.6+.5*und(u,.04)), rand(.012,.06),rand(-1,1))
    return loop(x)


def shore(duration):
    t = axis(duration+1.3)
    x = silence(duration+1.3)
    for c in range(2):
        ripple = (.64+.4*und(t,1.4)+.15*und(t,.12))
        x[:,c] = (noise(t,250,900)*.34 + noise(t,550,3500)*.16 + noise(t,2000,6500)*.05)*ripple
    for k in range(int(duration*25)):
        u = axis(rand(.035,.1))
        f = np.exp(rand(np.log(340),np.log(3200)))
        b = osc(f*(1+.22*(1-np.exp(-u*55))))*np.exp(-65*u)*env(u,.002,.008)
        add(x,rand(0,duration+1.24),b,rand(.02,.72),rand(-1,1))
    return loop(x)


def bush(duration):
    t = axis(duration+1.3)
    x = silence(duration+1.3)
    # Asynchronous distant crickets behind a few soloists
    for f in [3520, 4690, 5510]:
        add(x,0,noise(t,f*.91,f*1.09,4)*(.7+.28*und(t,2)+.15*und(t,.08)),.16,rand(-.9,.9))
    for k in range(14):
        freq = rand(2780,4950)
        gap = rand(.47,1.28)
        pos = rand(-1,1)
        pulses = rng.integers(3,6)
        loud = rand(.16,.61) if k>3 else rand(.8,1.42)
        for s in np.arange(rand(0,1),duration+1.3,gap):
            if rand() < .3:
                continue
            u = axis(.037*pulses)
            tone = osc(freq*(1+.012*np.sin(TAU*25*u)))*(.5-.5*np.cos(TAU*27*u))**1.35
            add(x,s+rand(-.08,.08),tone*env(u,.032,.06),rand(.45,1)*loud,pos)
    return loop(space(x,.35,.36,6800))


def birds(n):
    # Individually shaped syllables, including two independent syringeal voices.
    songs = [
        [(0,.39,[674,735,729,685,410]),(.33,.15,[702,915,793]),(.53,.52,[564,632,650,719,682,646,512]),
         (1.13,.24,[474,531,851,824,772]),(1.35,.48,[753,618,588,615,501,403]),
         (2.04,.61,[714,664,456,404,386,395,343]),(2.55,.23,[522,675,744,537])],
        [(0,.12,[1532,2261,2249,1634]),(.17,.14,[1763,2232,1923,1404]),
         (.54,.21,[1724,1865,2712,2138,1650]),(.82,.11,[2302,2744,1809]),
         (1,.32,[1634,1938,2300,2301,2177,2104,1614])],
        [(i*.49,.29,[247,274,292,292,288,278,265]) for i in range(5)],
        [(0,.35,[620,573,442,490]),(.38,.49,[590,852,929,908,870,704]),(.78,.32,[482,465,501,662]),
         (1.08,.36,[459,700,734,662,498]),(1.88,.43,[642,614,510,434,480,443])],
    ]
    x = silence(songs[n][-1][0]+songs[n][-1][1]+1.1)
    for i,(dt,d,notes) in enumerate(songs[n]):
        u = axis(d)
        f = np.interp(u,np.linspace(0,d,len(notes)),notes)
        f *= (1+.011*und(u,.03)+.012*np.sin(u*TAU*rand(10,26)))
        tone = osc(f)+osc(2*f)*.19+osc(3*f)*.085
        if n in [0,3]:
            tone += osc(f*(1.49+.08*und(u,.075)))*.24 + noise(u,970,2300)*.037
        amp = env(u,d*.2,d*.44)*(1+.17*und(u,.042))
        add(x,dt,amp*tone,rand(.61,1))
    return space(x,1.06,.51,3900)


def tread(grass):
    x = silence(.47)
    # Heel contact, compressing grit, toe scraping across grains on release
    for d,lo,hi,a,r,offset,g in [(.21,50,183,.017,25,0,.7),(.27,156,595,.014,16,.007,.43),
            (.34,860,4300,.05,12,.026,.24),(.18,200,1300,.05,20,.142,.27)]:
        u = axis(d)
        add(x,offset,noise(u,lo,hi)*np.exp(-u*r)*env(u,a,.03)*(1+.33*und(u,.009)),g)
    for k in range(115 if grass else 60):
        u = axis(rand(.005,.021))
        lo = rand(830,3600) if grass else rand(300,1300)
        add(x,rand(.002,.20),noise(u,lo,lo*1.6)*env(u,.002,.015),rand(.01,.066),rand(-.62,.62))
    if grass:
        u = axis(.37)
        add(x,.03, noise(u,1600,5900)*env(u,.025,.31)*(.7+.54*und(u,.023)),.19)
    return x


def shutter():
    x = silence(.6)
    for dt, amp, base in [(0,.75,960),(.018,1,230),(.083,.93,620),(.114,.95,240),(.137,.34,470),(.171,.21,820)]:
        u = axis(.125)
        impulse = noise(u,base,base*4.3)*.49 + noise(u,1850,6900)*.19
        body = sum(np.sin(TAU*u*base*k)*a for k,a in [(1,.38),(1.82,.3),(3.14,.15)])
        add(x,dt,(impulse+body)*np.exp(-u*85)*env(u,.0005,.025),amp,rand(-.23,.23))
    u = axis(.16)
    add(x,.16,(noise(u,370,1600)+osc(415+und(u,.08)*30))*env(u,.017,.037),.027)
    return space(x,.34,.18)


def page():
    x = silence(.57)
    for dt,d,att in [(0,.33,.15),(.22,.13,.018),(.25,.26,.013)]:
        u = axis(d)
        grain = noise(u,330,1370)+noise(u,1700,7100)*.45
        add(x,dt,grain*(1+.56*und(u,.02))*env(u,att,d-att),rand(.25,1),rand(-.48,.48))
    return x


def thunder():
    x = silence(10)
    for i in range(9):
        u = axis(rand(2,4.1))
        body = noise(u,36,94) + noise(u,100,226)*.4 + noise(u,180,707)*.11
        body *= (1+.42*und(u,.38)+.23*und(u,.112))*env(u,.15,u[-1]-.3)
        add(x,i*.55,body,np.exp(-i*.23),rand(-.79,.79))
    return space(x,2.7,.61,240)


def key(note, duration, velocity, pluck=False):
    """Felt hammers and muted steel, stretched partials and beating unison strings."""
    t = axis(duration)
    f = 440*2**((note-69)/12)*rand(.9987,1.0013)
    tone = np.zeros_like(t)
    softness = 1.27 - velocity*.48
    for h in range(1,18):
        # slightly inharmonic overtones; a fixed plucking position
        freq = f*h*np.sqrt(1+(.000028 if pluck else .000104)*h*h)
        phase = TAU*freq*t+rand(-.31,.31)
        harm = (np.sin(phase)+.68*np.sin(phase*1.0015)) / (h**softness)
        if pluck:
            harm *= np.sin(np.pi*h*.19)*1.55
        else:
            harm *= .86 if h==1 else .95*np.exp(-.14*h)
        tone += harm*np.exp(-t*(.68+f*.0006+h*(.31 if pluck else .24)))
    tone *= env(t,.003 if pluck else .011,min(.5,duration*.45))
    hammer = noise(t,90,620)*.16 + noise(t,540,3700)*(.15 if pluck else .038)
    return velocity*(tone + hammer*np.exp(-34*t)*env(t,.004,.087))


def bow(note, duration, vel, late=None):
    """Breathing long bow, gently uneven vibrato, bridge resonances, short slides."""
    t = axis(duration)
    f = 440*2**((note-69)/12)
    sustain = env(t,min(.58,duration*.38),min(.64,duration*.41))
    f0 = np.full_like(t,f)
    if late is not None:
        f0 *= 2**((late-note)*np.exp(-t*22)/12)
    f0 *= 1+.0037*und(t,.13)+.005*osc(5.1+.56*und(t,.09))*sustain+rand(-.0025,.0025)
    phase = TAU/R*np.cumsum(f0)
    x = np.zeros_like(t)
    for i in range(1,18):
        # Body transfer curve with bowed-string formants
        gain = np.interp(i*f,[46,90,144,217,251,418,740,980,2050,3700],[.5,.91,1.3,.9,1.7,1.05,.74,.51,.43,.08])
        x += gain*np.sin(phase*i+rand(-np.pi,np.pi))*(.69+.21*und(t,.45)+.18*sustain)/(i**.99)
    x += (.061*noise(t,90,925)+.019*noise(t,1230,4100))
    return x*(1+.13*und(t,1.65)+.12*und(t,.35))*sustain*vel


# The low open fifth is a constant, but the third disappears at the arch and
# the high return at dawn finally resolves it. Timebase is a 64 BPM quarter.
VOICINGS = [
    [38,45,50,54,57,64], [35,42,50,54,57,62],
    [31,38,47,50,57,62], [33,40,48,52,57,62],
    [35,42,50,54,57,62], [31,38,47,50,57,62],
    [38,45,50,54,57,64], [33,40,49,52,57,64],
    [31,38,47,50,57,66], [33,40,49,52,59,64],
    [38,45,50,54,57,62],
]
MELODY = [
    (0,69,1.75), (1.63,66,.94), (2.51,64,1.3), (3.84,62,2.65), (6.54,59,1.48),
    (8,57,3), (10.36,62,1.26), (11.65,64,2.24), (14.36,57,1.42),
    (16,62,1.91), (17.6,66,1.3), (18.76,69,1.3), (19.86,71,3), (22.65,69,1.25),
    (24,66,2), (25.72,64,.99), (26.52,62,1.64), (28,64,2.54), (30.35,69,1.25),
    (31.88,74,3.0), (34.52,71,1.72), (36.12,69,1.73), (37.82,66,.9), (38.55,64,1.67),
    (40,62,3.8)
]


def score(begin, end, style):
    beat = 60/64
    length = 45 if style=='film' else (end-begin)*beat+3.9
    piano, strings = silence(length), silence(length)
    for i in range(begin//4,end//4):
        bass,fifth,p,q,r,s = VOICINGS[i]
        when = (i*4-begin)*beat
        gain = [.69,.7,.65,.69,.78,.86,.91,.94,1,.94,.72][i]
        add(piano,when,key(bass,5,.41),gain,-.19)
        add(piano,when+.04,key(fifth,4.8,.24),gain,-.16)
        pattern = [(0,p),(.53,r),(1.53,q),(2,r),(3.35,s)]
        if i%2: pattern = [(.13,q),(.48,p),(1.36,r),(2.55,s),(3.52,r)]
        if i==10: pattern = [(.04,p),(.08,q),(.14,r),(.23,s),(.94,69),(1.85,74)]
        for k,(beatpos,note) in enumerate(pattern):
            add(piano,when+beatpos*beat+rand(0,.03),key(note,3.3,rand(.13,.245),True), gain,.43)
        if i>=2 or style=='dawn':
            for n,a,pan in [(bass,.28,-.33),(fifth,.22,.17),(q,.15,.39),(p,.23,-.57)]:
                if i<5 and n==q: continue
                add(strings,when+rand(-.28,0),bow(n,4.84 if i!=10 else 5.65,a),gain,pan)
    last = None
    for start,note,d in MELODY:
        if not begin<=start<end: continue
        t = (start-begin)*beat
        add(piano,t+.026,key(note,4.6,rand(.40,.58)),1 if style!='shadow' else .26,-.24)
        if start>=7.99 or style=='dawn':
            add(strings,t-.1,bow(note-12,d*beat+.37,.39,last),1,.07)
            last = note-12
        if 23<start<40 and style!='shadow':
            add(strings,t-.05,bow(note,d*beat+.54,.19),1,.3)
    x = space(piano,3.6,.54,4000) + space(strings,3.96,.49,2930)
    return x*env(axis(length),.038,2.6)[:,None]


# Relative gains are carried through to the browser so the film and game share a mix.
bank = {}
meta = {}


def keep(name,x,rms=None,h=None):
    a = peak(x,h) if h else norm(x,rms)
    # Peak-normalised sprite; keep the actual mix gain in a tiny table.
    gain = np.max(np.abs(a))/.83
    bank[name] = a.astype(np.float32)
    meta[name] = {'gain':round(float(gain),6)}
    print(name, 'duration', round(len(a)/R,3),'peak', round(gain*.83,3), flush=True)


def sfx():
    keep('air',sandwind(18),.025)
    keep('wind',sandwind(12,True),.047)
    keep('water',shore(10),.039)
    keep('dusk',bush(14),.012)
    for k in range(4):
        keep('bird'+str(k),birds(k),h=[.117,.061,.062,.094][k])
    for k in range(8):
        keep('step'+str(k),tread(k>=4),h=.245)
    keep('shutter',shutter(),h=.56)
    keep('page',page(),h=.17)
    keep('weather',thunder(),h=.23)


def music():
    keep('lastlight',score(0,8,'first'),.059)
    keep('threshold',score(8,16,'first'),.057)
    keep('south',score(16,24,'shadow'),.052)
    keep('spring',score(24,32,'shadow'),.061)
    keep('dawn',score(32,44,'dawn'),.098)
    v = silence(4.1)
    for d,n in [(0,57),(.11,64),(.53,69)]:
        add(v,d,key(n,3.05,.43,True),1,rand(-.5,.5))
    keep('glint',space(v,2.81,.77),h=.144)


def encode():
    target = ROOT/'assets'/'sound.mp3'
    cmd = ['ffmpeg','-v','error','-y','-f','f32le','-ac','2','-ar',str(R),'-i','-',
           '-codec:a','libmp3lame','-b:a','144k','-ar',str(R),str(target)]
    frames = 0
    with subprocess.Popen(cmd, stdin=subprocess.PIPE) as p:
        for name,x in bank.items():
            pad = np.zeros((4096,2),np.float32)
            p.stdin.write(pad.tobytes())
            frames += len(pad)
            entry = meta[name]
            entry.update(start=frames/R, duration=len(x)/R)
            p.stdin.write((x/entry['gain']).astype('f').tobytes())
            frames += len(x)
        p.stdin.write(pad.tobytes())
        p.stdin.close()
        assert p.wait()==0
    (ROOT/'assets'/'sound.json').write_text(json.dumps(meta,indent=2)+'\n')


def filmout(name, x):
    x *= env(np.arange(len(x))/R,.42,1.53)[:,None]
    x = resample_poly(np.tanh(x*2.37),3,2,axis=0)
    write(ROOT.parent/(name+'.wav'),48000,(peak(x,.54 if name=="trailer" else .87)*32767).astype(np.int16))


def films():
    x = silence(45)
    add(x,0, np.tile(bank['air'],(3,1)),1.14)
    add(x,.66,bank['bird0'],1.07)
    add(x,10.5,bank['wind'],.64)
    add(x,18,bank['weather'],.57)
    add(x,20,bank['dusk'],.97)
    add(x,24,bank['bird2'],1.3)
    add(x,32,bank['water'],.77)
    add(x,41.12,bank['bird1'],.81)
    add(x,.65,norm(score(0,44,'film'),.119))
    for dt,vol in [(7.88,.54),(30.66,.68)]:
        add(x,dt,bank['shutter'],vol)
    filmout('trailer',x)
    x = silence(70)
    t = axis(70)
    def bed(name,a,b,fade,vol):
        gain = np.interp(t,[a-fade,a,b,b+fade],[0,vol,vol,0])
        looped = np.tile(bank[name],(int(len(t)/len(bank[name]))+1,1))[:len(t)]
        add(x,0,looped*gain[:,None])
    bed('air',0,70,2,1)
    bed('wind',20,32,8,.81)
    bed('dusk',32,57,9,1)
    bed('water',51,70,5,.84)
    for dt,n,g in [(0,'lastlight',1),(1,'bird0',1),(10.44,'glint',.83),(15,'bird1',.8),
                   (20,'weather',.79),(24,'bird3',.82),(29.35,'threshold',1),
                   (42,'bird2',.94),(47.4,'south',1),(60.4,'dawn',1),(65,'bird0',.86)]:
        add(x,dt,bank[n],g)
    for dt in [10,29,47,60]:
        add(x,dt,bank['shutter'])
    for a,b,k in [(3,7,4),(13,25,0),(33,43,0),(50,57,4)]:
        for i,s in enumerate(np.arange(a,b,.492)):
            add(x,s+rand(-.03,.03),bank['step'+str(k+i%4)],rand(.44,.69))
    filmout('demo',x)


if __name__ == '__main__':
    sfx()
    music()
    encode()
    if '--films' in sys.argv: films()
