"""Generate the Hindi IVR clips used by the farmer-phone screen.

Run:  python audio/make_audio.py      (needs `pip install edge-tts` and internet)
Demo voice: Microsoft Edge neural TTS (hi-IN-SwaraNeural). In a pilot the same scripts go through Bhashini
(Government of India language platform) or a recorded human voice in Dhundhari / Marwari; scripts are kept short and
every instruction is confirmed by a keypress, never by speech recognition.
The same text is shown on screen in app/app.js (IVR object), so the audio and the transcript stay in step.
"""
import asyncio, os
import edge_tts

HERE = os.path.dirname(os.path.abspath(__file__))
VOICE = 'hi-IN-SwaraNeural'
CLIPS = {
    'call_schedule': 'राम राम सा, किसान भाई। नीर ऊर्जा की ओर से कल का समय। कल सुबह सात से दस बजे तक पंप बंद रखें। '
                     'दोपहर बारह से तीन बजे तक पंप चलाएँ और टंकी भरें। इस हफ़्ते आपके पानी के हिस्से में से '
                     'छह सौ घन मीटर बाकी है। मानने के लिए एक दबाएँ। कल नहीं मान सकते तो दो दबाएँ। '
                     'जल साथी से बात करने के लिए नौ दबाएँ।',
    'key1': 'धन्यवाद। आपकी हाँ दर्ज हो गई। कल शाम फिर फ़ोन आएगा।',
    'key2': 'ठीक है। आप अपने समय पर पंप चला सकते हैं। बिजली नहीं कटेगी। बस इस हफ़्ते का पानी बचत भुगतान नहीं मिलेगा।',
    'key9': 'आपकी जल साथी कल दिन में आपको फ़ोन करेंगी। धन्यवाद।',
    'receipt': 'इस हफ़्ते की रसीद। आपके पंप ने तीस यूनिट बिजली ली, यानी लगभग दो सौ दस घन मीटर पानी। '
               'आपकी सामान्य खपत से एक सौ घन मीटर पानी बचा। एक सौ बासठ रुपये अग्रिम आपके खाते में भेजे गए। '
               'पूरा हिसाब सीज़न के अंत में होगा।',
}


async def main():
    for name, text in CLIPS.items():
        out = os.path.join(HERE, name + '.mp3')
        await edge_tts.Communicate(text, VOICE, rate='-8%').save(out)
        print('wrote', out)


if __name__ == '__main__':
    asyncio.run(main())
