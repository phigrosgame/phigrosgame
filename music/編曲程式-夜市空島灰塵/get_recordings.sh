#!/bin/bash
# the recordings that the tunes are played with, about 5 GB, into ./recordings:  bash get_recordings.sh [folder]
# needs git (2.35 or newer), python3 with numpy soundfile tinysoundfont
set -e
HERE="$(cd "$(dirname "$0")" && pwd)"; R="${1:-$HERE/recordings}"; mkdir -p "$R/new"; cd "$R"
get(){ # folder, place on GitHub, then the parts to take
  local d="$1" u="$2"; shift 2; echo "$d"
  [ -d "$d/.git" ] || git clone -q --depth 1 --filter=blob:none --no-checkout "https://github.com/$u.git" "$d"
  mkdir -p "$d/.git/info"; echo '* -text' > "$d/.git/info/attributes"  # sound files must not get new line ends
  ( cd "$d"; if [ $# -gt 0 ]; then git sparse-checkout init --no-cone; git sparse-checkout set --no-cone "$@"; fi; git checkout -q HEAD )
}
S='/Idiophones/Struck Idiophones/'; M='/Membranophones/Struck Membranophones/'
get VCSL sgossner/VCSL /LICENSE '/Aerophones/Edge-blown Aerophones/Ball Whistle/' '/Aerophones/Free Aerophones/Harmonica-Hohner-Super64/' '/Aerophones/Reed Aerophones/' '/Chordophones/Composite Chordophones/Concert Harp/' '/Chordophones/Composite Chordophones/Strumstick/' '/Chordophones/Zithers/Dan Tranh/' '/Chordophones/Zithers/Upright Piano, Knight/' '/Idiophones/Plucked Idiophones/Kalimba, Kenya/' \
  "$S"{Cabasa,Cajon,Claps,'Clash Cymbals 1',Claves,Cowbells,'Finger Cymbals',Glockenspiel,'Gong 1',Guiro,'Hand Chimes',Marimba,'Mark Trees','Shaker, Small','Suspended Cymbal 1','Tambourine 1','Tambourine 2',Triangles,Vibraphone,Vibraslap,Woodblock}/ \
  "$M"{'Bass Drum 1','Bass Drum 2',Bongos,Conga,'Frame Drum','Tom 1','Tom 2'}/
get VSCO-2-CE sgossner/VSCO-2-CE /LICENSE /Strings/ /Woodwinds/ /Brass/Trumpet/ '/Brass/F Horn/'
get dsmolken.double-bass sfzinstruments/dsmolken.double-bass
get spanish-classical-guitar freepats/spanish-classical-guitar
get new/aliexpress-erhu sfzinstruments/aliexpress-erhu /LICENSE /Samples/
get new/body_percussion sfzinstruments/body_percussion /LICENSE /Samples/
get new/button-accordion-HN freepats/button-accordion-HN '/*.flac' /LICENSE.txt
get new/jlearman.jRhodes3d sfzinstruments/jlearman.jRhodes3d /LICENSE /jRhodes3d-mono/
get new/karoryfer.weresax sfzinstruments/karoryfer.weresax /LICENSE '/Samples/alto/*_cnd.wav'
get new/karoryfer.swagbass sfzinstruments/karoryfer.swagbass /LICENSE /notes/
get new/karoryfer.emilyguitar sfzinstruments/karoryfer.emilyguitar /LICENSE /notes/
get new/karoryfer.black-and-green-guitars sfzinstruments/karoryfer.black-and-green-guitars /LICENSE /Samples/green/ord/ /Samples/green/stac/ /Samples/green/hammer/ /Samples/black/ord/ /Samples/black/stac/
get new/synthesizer-percussion freepats/synthesizer-percussion /LICENSE /samples/
get new/virtuosity_drums sfzinstruments/virtuosity_drums /LICENSE /Samples/{mid,oh}/{kick,snare,hh,ride,crash,htom,ltom}/ /Samples/kickmic/kick/
get GeneralUser-GS mrbumpy409/GeneralUser-GS /GeneralUser-GS.sf2 /documentation/LICENSE.txt
cp GeneralUser-GS/GeneralUser-GS.sf2 GeneralUser.sf2
RECORDINGS="$R" python3 "$HERE/prep.py" > /dev/null
echo "done: $(du -sh --exclude=.git "$R" | cut -f1)"
