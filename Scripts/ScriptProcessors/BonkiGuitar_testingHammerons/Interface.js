reg i = 0;

 Globals.g_forcedHandPositionFret = -1;
 Globals.g_forcedString = -1;
 Globals.g_handPositionFret = 0;
 Globals.g_strumSpeed = 1;



 
 
 include("KeyswitchConstants.js");
 
 include("NoteRangeAndOpenStringNote.js");
 
 
 const var TooltipLabel = Content.getComponent("TooltipLabel");
 
 
 
 Globals.g_resetNotes = false;
 
 Globals.g_frettingEngine = FrettingEngine.NATURAL;
 Globals.g_legatoRange = 2;
 
 //Globals.g_releaseVolume = 5;
 
 Globals.g_timeStretchRatio = 1;
 
 Globals.g_strummingModeOn = false;
 
 
 var timeStretchRatioBeforeDisabling = 1;
 
 
 const var NONOTE = -1;
 



 
 namespace KeyboardColors{
 	const var KEYSWITCHES = Colours.withAlpha(Colours.red, 0.5);
 	const var FULLSTRUMKEYSWITCHES = Colours.withAlpha(Colours.red, 0.5);
 	const var INDIVSTRUMKEYSWITCHES = Colours.withAlpha(Colours.cyan, 0.5);
 	const var NOTES = Colours.withAlpha(Colours.cyan, 0.5);
 	const var PERCUSSION = Colours.withAlpha(Colours.green, 0.5);
 	const var LEGATO = Colours.withAlpha(Colours.cornflowerblue, 0.5);
 	const var FORCEFRETHAND = Colours.withAlpha(Colours.deeppink, 0.5);
 	const var FRETTINGENGINEKEYSWITCH = Colours.withAlpha(Colours.orange, 0.5)
 }
 
 
 
 Globals.g_stringPerformance = [];
 Globals.g_stringPerformance.reserve(NUMOFSTRINGS * 2);
 for(var i = 0; i < NUMOFSTRINGS * 2; i++){
 	Globals.g_stringPerformance.push(PerformanceType.SUSTAIN);
 }
 
 
 //size of this constant array is number of enums in PerformanceType
 const var stringPerformanceImgs = [];
 
 stringPerformanceImgs.reserve(PerformanceType.NUMOFPERFORMANCES);
 
 for(i = 0; i < PerformanceType.NUMOFPERFORMANCES; i++){
 
 	// By default, everything will just have the sustain articulation image
 
 	stringPerformanceImgs.push("{PROJECT_FOLDER}PlayingMode_FretIndicator.png");
 }
 
 stringPerformanceImgs[PerformanceType.SUSTAIN] = "{PROJECT_FOLDER}PlayingMode_FretIndicator.png";
 
 stringPerformanceImgs[PerformanceType.MUTE] = "{PROJECT_FOLDER}PlayingMode_FretIndicator_Mute.png";
 
 stringPerformanceImgs[PerformanceType.LEGATOUP] = "{PROJECT_FOLDER}PlayingMode_FretIndicator_Legatoup.png";
 
 stringPerformanceImgs[PerformanceType.LEGATODOWN] = "{PROJECT_FOLDER}PlayingMode_FretIndicator_Legatodown.png";
 
 stringPerformanceImgs[PerformanceType.HARMONIC] = 
 "{PROJECT_FOLDER}PlayingMode_FretIndicator_Harmonic.png";
 
 stringPerformanceImgs[PerformanceType.TREMOLO] = 
 "{PROJECT_FOLDER}PlayingMode_FretIndicator_Tremolo.png";
 
 
 
 
 
 
 inline function setImage(imgObject, imgAddress){
 	imgObject.set("fileName", imgAddress);
 }
 
 inline function displayFret(fretImg, stringNum)
 {
 	
 	// something isn't getting updated or some strings just wont update?
 
 if(!isDefined(fretImg)){
	 return;
 }
 
 	if(Globals.g_stringPerformance[stringNum] == PerformanceType.SUSTAIN)
 	{
 		fretImg.set("fileName", stringPerformanceImgs[PerformanceType.SUSTAIN]);
 	}
 	else if(Globals.g_stringPerformance[stringNum] == PerformanceType.MUTE)
 	{
 
 		fretImg.set("fileName", stringPerformanceImgs[PerformanceType.MUTE]);
 	}
 	else if(Globals.g_stringPerformance[stringNum] == PerformanceType.LEGATOUP)
 	{
 		fretImg.set("fileName", stringPerformanceImgs[PerformanceType.LEGATOUP]);
 	}
 	else if(Globals.g_stringPerformance[stringNum] == PerformanceType.LEGATODOWN)
 	{
 
 		fretImg.set("fileName", stringPerformanceImgs[PerformanceType.LEGATODOWN]);
 		
 	}	
 	else if(Globals.g_stringPerformance[stringNum] == PerformanceType.HARMONIC)
 	{
 
 
 		fretImg.set("fileName", stringPerformanceImgs[PerformanceType.HARMONIC]);
 		
 	}else if(Globals.g_stringPerformance[stringNum] == PerformanceType.TREMOLO)
 	{
 
 
 		fretImg.set("fileName", stringPerformanceImgs[PerformanceType.TREMOLO]);
 		
 	}else{
 	
 		fretImg.set("fileName", stringPerformanceImgs[PerformanceType.SUSTAIN]);
 	}
 			
 	fretImg.set("visible", true);
 }
 
 
 
 
 inline function onResetGlobalRRButtonControl(component, value)
 {
 	if(value){
 		Globals.g_stringNote1 = -1;
 		Globals.g_stringNote2 = -1;
 		Globals.g_stringNote3 = -1;
 		Globals.g_stringNote4 = -1;
 		Globals.g_stringNote5 = -1;
 		Globals.g_stringNote6 = -1; 
 		
 		//some notes have a problem of just hanging and not getting off the stringNote array in FrettingEngine
 		Globals.g_resetNotes = true;
 		//Globals.g_resetNotes is put back to false in FrettingEngine after it recognizes it
 	}
 	
 	Engine.allNotesOff();
 	
 };
 
 var btnResetRR = Content.getComponent("ResetGlobalRRButton");
if (isDefined(btnResetRR))
	btnResetRR.setControlCallback(onResetGlobalRRButtonControl);
 
 
 
 //making sure an array is completely uniform
 inline function isUniform(buffer, bufferSize){
 	local checker = buffer[0];
 
 
 	for(var i = 1; i < bufferSize; i++){
 		if(checker != buffer[i])
 			return false;
 	}
 
 	
 	return true;
 	
 }
 
 
 
 
 //every index is a fret
 const var xPosOfFretBorder = [0, 4, 35, 69, 101, 132, //0
 							 160, 187, 212, 237, 260, //6
 							 282, 302, 320, 338, 355, //10
 							 372, 387, 401, 414, 428, 
 							 439, 451, 462, 472, 483, 496];
 
 

 
 Globals.g_stringActiveRRs = [];
 Globals.g_stringActiveRRs.reserve(NUMOFSTRINGS * 2);

for(i = 0; i < NUMOFSTRINGS * 2; i++){
	Globals.g_stringActiveRRs.push(NO_NOTE);
}

 
 Synth.deferCallbacks(true);
  Content.makeFrontInterface(1020, 600);
include("AltarFXWiring.js");
include("PresetManager.js");
include("KeyboardTooltips.js");
 
 
 
 // Setting up Double Tracking
 
 const var LeftGuitarGain = Synth.getEffect("LeftGuitarGain");
 
 const var RightGuitarGain = Synth.getEffect("RightGuitarGain");
 
 const var RightContainerMute = Synth.getMidiProcessor("RightContainerMute");

 // Enforce fixStuckNotes = 1 on all 19 MidiMuter processors
 const var allMuterIds = [
     "LeftSusContainerMute", "LeftMuteContainerMute", "LeftTremoloContainerMute",
     "LeftTsTremoloContainerMute", "LeftNonTsTremoloContainerMute", "LeftHarmonicContainerMute",
     "LeftPowerChordSusContainerMute", "LeftPowerChordMuteContainerMute", "LeftLegatoContainerMute",
     "RightContainerMute",
     "RightSusContainerMute", "RightMuteContainerMute", "RightTremoloContainerMute",
     "RightTsTremoloContainerMute", "RightNonTsTremoloContainerMute", "RightHarmonicContainerMute",
     "RightPowerChordSusContainerMute", "RightPowerChordMuteContainerMute", "RightLegatoContainerMute"
 ];
 for (var mIdx = 0; mIdx < allMuterIds.length; mIdx++)
 {
     var muterMp = Synth.getMidiProcessor(allMuterIds[mIdx]);
     if (muterMp != 0)
         muterMp.setAttribute(muterMp.fixStuckNotes, 1.0);
 }
 
 
 inline function onDoubleTrackingBtnControl(component, value)
 {
	


 	if(value){
 		LeftGuitarGain.setAttribute(LeftGuitarGain.Balance, -100.0);
 	
 		RightContainerMute.setAttribute("Bypass", false);
 		RightGuitarGain.setAttribute(RightGuitarGain.Gain, 0.0);
		AltarFX.setMonoProcessing(false);
	}else{
 		
 		LeftGuitarGain.setAttribute(LeftGuitarGain.Balance, 0.0);
 	
 		RightContainerMute.setAttribute("Bypass", true);
 		RightGuitarGain.setAttribute(RightGuitarGain.Gain, -100.0);
		AltarFX.setMonoProcessing(true);
	}
 };
 
 Content.getComponent("DoubleTrackingBtn").setControlCallback(onDoubleTrackingBtnControl);
AltarFX.setMonoProcessing(Content.getComponent("DoubleTrackingBtn").getValue() == 0);
 
 
 inline function onStrummingModeEnableBtnControl(component, value)
 {
 	if(value){
 		Globals.g_strummingModeOn = true;
 	}else{
 		Globals.g_strummingModeOn = false;
 	}
 };
 
 Content.getComponent("StrummingModeEnableBtn").setControlCallback(onStrummingModeEnableBtnControl);
 
 
 
 // Setting up playing mode GUI
 
 
 
 const var handPositionFretLabel = Content.getComponent("handPositionFretLabel");
 
 
 const var HandPositionFretForceKnob = Content.getComponent("HandPositionFretForceKnob");
 
 inline function handPositionFretForceKnobChange(value){
 
 	Globals.g_forcedHandPositionFret = value - 2;
 	
 	
 
 }
 
 inline function onHandPositionFretForceKnobControl(component, value)
 {
 	handPositionFretForceKnobChange(value);
 };
 
 Content.getComponent("HandPositionFretForceKnob").setControlCallback(onHandPositionFretForceKnobControl);
 
 
 
 const var StringForceKnob = Content.getComponent("StringForceKnob");
 
 
 inline function onStringForceKnobControl(component, value)
 {
 	Globals.g_forcedString = value - 2;
 	moveForceString(Globals.g_forcedString);
 	//Console.print(Globals.g_forcedString);
 };
 
 Content.getComponent("StringForceKnob").setControlCallback(onStringForceKnobControl);
 
 
 
 
 const var FrettingEngineComboBox = Content.getComponent("FrettingEngineComboBox");
 
 
 inline function onFrettingEngineComboBoxControl(component, value)
 {
 	Globals.g_frettingEngine = value;
 };
 
 Content.getComponent("FrettingEngineComboBox").setControlCallback(onFrettingEngineComboBoxControl);
 
inline function changeFrettingEngine(notePlayed){
	if(notePlayed == FrettingEngineKeySwitch.NATURAL){
		Globals.g_frettingEngine = FrettingEngine.NATURAL;
		FrettingEngineComboBox.setValue(FrettingEngine.NATURAL);
		return true;
	}else if(notePlayed == FrettingEngineKeySwitch.MELODY){
		Globals.g_frettingEngine = FrettingEngine.MELODY;
		FrettingEngineComboBox.setValue(FrettingEngine.MELODY);
		return true;
	}else if(notePlayed == FrettingEngineKeySwitch.CHORDS){
		Globals.g_frettingEngine = FrettingEngine.CHORDS;
		FrettingEngineComboBox.setValue(FrettingEngine.CHORDS);
		return true;
	}else{
		return false;
	}
}
 
 
 const var StringRRLabel = [];
 
 StringRRLabel.reserve(NUMOFSTRINGS);
                            
for(i = 0; i < NUMOFSTRINGS; i++){
	StringRRLabel.push(Content.getComponent("String" + (i + 1) + "RRLabel"));
}
 
 
 const var DebugPanel = Content.getComponent("DebugPanel");
 
 const var PlayingModeBG = Content.getComponent("PlayingModeBG");
 
 const var ShowArticulationsButton = Content.getComponent("ShowArticulationsButton");
 
 
 const var CurrArticulationPlayingLabel = Content.getComponent("CurrArticulationPlayingLabel");
 
 inline function updateCurrArticPlayingLabel(){
 	
 
 	if(Globals.g_currArticulationPlaying == PerformanceType.SUSTAIN)
 		CurrArticulationPlayingLabel.set("text", "Sustain");
 	else if(Globals.g_currArticulationPlaying == PerformanceType.MUTE)
 		CurrArticulationPlayingLabel.set("text", "Mute");
 	else if(Globals.g_currArticulationPlaying == PerformanceType.HARMONIC)
 		CurrArticulationPlayingLabel.set("text", "Harmonic");
 	else if(Globals.g_currArticulationPlaying == PerformanceType.TREMOLO)
 		CurrArticulationPlayingLabel.set("text", "Tremolo");
 	else if(Globals.g_currArticulationPlaying == PerformanceType.SFX)
 			CurrArticulationPlayingLabel.set("text", "SFX");
 	else if(Globals.g_currArticulationPlaying == PerformanceType.LEGATODOWN)
 			CurrArticulationPlayingLabel.set("text", "Slide");
 	else if(Globals.g_currArticulationPlaying == PerformanceType.LEGATOUP)
 			CurrArticulationPlayingLabel.set("text", "Slide");
 	else if(Globals.g_currArticulationPlaying == PerformanceType.LEGATOGENERAL)
 			CurrArticulationPlayingLabel.set("text", "Slide");
 	else if(Globals.g_currArticulationPlaying == PerformanceType.POWERCHORDSUS)
 			CurrArticulationPlayingLabel.set("text", "Power Chord Sustain");
 	else if(Globals.g_currArticulationPlaying == PerformanceType.POWERCHORDMUTE)
 			CurrArticulationPlayingLabel.set("text", "Power Chord Mute");
 }
 
 
 
 
 
 // setting up the buttons that show the GUI
 
 const var AllGuiPages = [Content.getComponent("PlayingModeBG"),
                          Content.getComponent("DebugPanel"),
                          Content.getComponent("ArticulationBG"),
                          Content.getComponent("FXRackBG")];
 
 const var AllShowPageButtons = [Content.getComponent("ShowPlayingModeButton"),
                                 Content.getComponent("ShowArticulationsButton"),
                                 Content.getComponent("ShowDebugPanelButton"),
                                 Content.getComponent("ShowFXRackButton")];
 
 
 
 inline function hideAllGuiPagesAndTurnOffPageBtns(){
	 for(Page in AllGuiPages){
		 Page.set("visible", false);
	 }
	 
	 for(ShowPageButton in AllShowPageButtons){
		 ShowPageButton.setValue(0);
	 }
 }
 
 inline function onShowDebugPanelButtonControl(component, value)
 {
 
 	if(value){
 		DebugPanel.set("visible", true);
 		ShowPlayingModeButton.setValue(1);
 		ShowArticulationsButton.setValue(0);
 		PlayingModeBG.set("visible", 1);
 		ArticulationBG.set("visible", false);
 		}
 	else
 		DebugPanel.set("visible", false);
 	
 	
 };
 
 Content.getComponent("ShowDebugPanelButton").setControlCallback(onShowDebugPanelButtonControl);
 
 
 
 const var ShowPlayingModeButton = Content.getComponent("ShowPlayingModeButton");
 
 ShowPlayingModeButton.setValue(0);
 PlayingModeBG.set("visible", true);
 
 inline function onShowPlayingModeButtonControl(component, value)
 {
 	
 	if(ShowPlayingModeButton.getValue() == 0){
 		hideAllGuiPagesAndTurnOffPageBtns();
 	}else{
	 	hideAllGuiPagesAndTurnOffPageBtns();
 		ShowPlayingModeButton.setValue(1);
 		PlayingModeBG.set("visible", true);

 	}
 
 };
 
 Content.getComponent("ShowPlayingModeButton").setControlCallback(onShowPlayingModeButtonControl);
 
 const var ArticulationBG = Content.getComponent("ArticulationBG");
 
 ArticulationBG.set("visible", false);
 
 inline function onShowArticulationsButtonControl(component, value)
 {
 	if(value == 0){
 		ArticulationBG.set("visible", false);
 		ShowPlayingModeButton.setValue(1);
 		DebugPanel.set("visible", false);
 		PlayingModeBG.set("visible", false);
 	}else{
 		hideAllGuiPagesAndTurnOffPageBtns();
 		ShowArticulationsButton.setValue(1);
 		ArticulationBG.set("visible", true);
 	}
 };
 
 Content.getComponent("ShowArticulationsButton").setControlCallback(onShowArticulationsButtonControl);
 
 
 const var FXRackBG = Content.getComponent("FXRackBG");
 
 const var ShowFXRackButton = Content.getComponent("ShowFXRackButton");
 
 

inline function onShowFXRackButtonControl(component, value)
{
	 if(value == 0){
 		 hideAllGuiPagesAndTurnOffPageBtns();
 		PlayingModeBG.set("visible", true);
 	}else{
 		hideAllGuiPagesAndTurnOffPageBtns();
 		ShowFXRackButton.setValue(1);
 		FXRackBG.set("visible", true);
 	}
};

Content.getComponent("ShowFXRackButton").setControlCallback(onShowFXRackButtonControl);

 

 //setting up fretMarkers
 
 var fretImages = [];
 for (var str = 0; str < NUMOFSTRINGS; str++){
 	
 	var row = [];
 	
 	for (var j = 0; j < NOTESPERSTRING; j++){
 		row.push(Content.getComponent("String" + (str + 1) + "Fret" + j + "Marker"));
 	}
 	fretImages.push(row);
 }
 
 
 for (var i = 0; i < NUMOFSTRINGS; i++){
 	for (var j = 0; j < NOTESPERSTRING; j++){
 		fretImages[i][j].set("fileName", "{PROJECT_FOLDER}PlayingMode_FretIndicator.png");
 		fretImages[i][j].set("visible", true);
 	}
 }
 
 const var fretImageGroups = [];
 fretImageGroups.reserve(NUMOFSTRINGS);
 for(i = 0; i < NUMOFSTRINGS; i++){
	 fretImageGroups.push(Content.getComponent("String" + (i + 1) + "FretMarkers"));
 }
 

 
 
 const var String1Fret0Marker = Content.getComponent("String1Fret0Marker");
 
 /*const var stringFretMarkerStartYs = [];
 const var stringFretMarkerEndYs = [];
 stringFretMarkerStartYs.reserve(NUMOFSTRINGS);
 for(i = 0; i < NUMOFSTRINGS; i++){
 	stringFretMarkerStartYs.push(0);
 	stringFretMarkerEndYs.push(0);
 }
 
 Console.print(fretImages[0].length);
 
for(i = 0; i < NUMOFSTRINGS; i++){
	stringFretMarkerStartYs[i] = fretImages[i][0].get("y");
	stringFretMarkerEndYs[i] = fretImages[i][NOTESPERSTRING - 1].get("y");
}*/


// yeah just get the current y values of the images bruh

inline function distributeFretMarkersHorizontally(fretToDistribute, fretImages, fretImageGroups){
	local numOfStrings = fretImages.length;
	local highestFret = fretImages[0][fretToDistribute];
	local lowestFret = fretImages[numOfStrings - 1][fretToDistribute];
	local highestFretImageGroup = fretImageGroups[0];
	local lowestFretImageGroup = fretImageGroups[numOfStrings - 1];
	
	
	local yValOfHighestFretImageGroup = highestFretImageGroup.get("y"); 
	local yValOfLowestFretImageGroup = lowestFretImageGroup.get("y"); 
	
	local yValOfHighestFret = highestFret.get("y");
	local yValOfLowestFret = lowestFret.get("y");

	
	
	local xValOfHighestFretImageGroup = highestFretImageGroup.get("x"); 
	local xValOfLowestFretImageGroup = lowestFretImageGroup.get("x"); 
	
	
	local xValOfHighestFret = highestFret.get("x");
	local xValOfLowestFret = lowestFret.get("x");
	
	
	local fretImageToMove;
	local xValOfNextFret;
	local yValOfNextFret;
	
	local yValOfNextFretGroup;
	local xValOfNextFretGroup;
	
	local fretImageToMoveGroup;
	
	local horiDistBetweenEachFretPerY;
	local horiDistBetweenLowestAndHighestFret;
	
	
	horiDistBetweenLowestAndHighestFret = (xValOfHighestFret + xValOfHighestFretImageGroup) - (xValOfLowestFret + xValOfLowestFretImageGroup);
	
	horiDistBetweenEachFretPerY = horiDistBetweenLowestAndHighestFret / ((yValOfLowestFret + yValOfLowestFretImageGroup) - (yValOfHighestFret + yValOfHighestFretImageGroup));

	
	
	for(var j = 1; j < numOfStrings - 1; j++){
		fretImageToMove = fretImages[j][fretToDistribute];
		fretImageToMoveGroup = fretImageGroups[j];
		yValOfNextFret = fretImageToMove.get("y");
		yValOfNextFretGroup = fretImageToMoveGroup.get("y");
		xValOfNextFretGroup = fretImageToMoveGroup.get("x");
		
		// each sub-most parantheses is a way to translate to the absolute positioning instead of being relative to the parent panels
		
		xValOfNextFret = ( (xValOfLowestFret + xValOfLowestFretImageGroup) + (horiDistBetweenEachFretPerY * ((yValOfLowestFret + yValOfLowestFretImageGroup) - (yValOfNextFret + yValOfNextFretGroup))) ) - xValOfNextFretGroup;
		

		
		fretImageToMove.set("x", xValOfNextFret);
		
	}
	
	
}


inline function distributeFretMarkersVertically(stringToDistribute, fretImages){
	local numOfFrets = fretImages[stringToDistribute].length;
	local fretsOfStringToDistribute = fretImages[stringToDistribute];
	local firstFretMarker = fretsOfStringToDistribute[0];
	local lastFretMarker = 	fretsOfStringToDistribute[fretsOfStringToDistribute.length - 1];
	local xValOfNextFret;
	local yValOfNextFret;
	local xValOfFirstFret = firstFretMarker.get("x");
	local xValOfLastFret = lastFretMarker.get("x");
	local yValOfFirstFret = firstFretMarker.get("y");
	local yValOfLastFret = lastFretMarker.get("y");
	
	local vertDistBetweenEachFretPerX;
	local vertDistBetweenFirstAndLastFret;
	
	
	vertDistBetweenFirstAndLastFret = yValOfLastFret - yValOfFirstFret;
	
	vertDistBetweenEachFretPerX = vertDistBetweenFirstAndLastFret / (xValOfLastFret - xValOfFirstFret);
	
	
	
	for(var j = 1; j < numOfFrets - 1; j++){
		xValOfNextFret = fretsOfStringToDistribute[j].get("x");
		yValOfNextFret = yValOfFirstFret + (vertDistBetweenEachFretPerX * (xValOfNextFret - xValOfFirstFret));
		
		fretsOfStringToDistribute[j].set("y", yValOfNextFret);
		
	}
}
 
 
 /*
 for (i = 0; i < NUMOFSTRINGS; i++){
 distributeFretMarkersVertically(i, fretImages);
 }
 
 for (i = 0; i < NOTESPERSTRING; i++){
 distributeFretMarkersHorizontally(i, fretImages, fretImageGroups);
 }
 */
 
 
 inline function updateStringRRLabels()
 {

 
 /*	StringRRLabel[0].set("text", Globals.g_string1ActiveRR);
 	StringRRLabel[1].set("text", Globals.g_string2ActiveRR);
 	StringRRLabel[2].set("text", Globals.g_string3ActiveRR);
 	StringRRLabel[3].set("text", Globals.g_string4ActiveRR);
 	StringRRLabel[4].set("text", Globals.g_string5ActiveRR);
 	StringRRLabel[5].set("text", Globals.g_string6ActiveRR);*/
 	
 	StringRRLabel[0].set("text", Globals.g_stringActiveRRs[0]);
 	StringRRLabel[1].set("text", Globals.g_stringActiveRRs[1]);
 	StringRRLabel[2].set("text", Globals.g_stringActiveRRs[2]);
 	StringRRLabel[3].set("text", Globals.g_stringActiveRRs[3]);
 	StringRRLabel[4].set("text", Globals.g_stringActiveRRs[4]);
 	StringRRLabel[5].set("text", Globals.g_stringActiveRRs[5]);
 	
 	for(i = 0; i < Globals.g_stringActiveRRs.length; i++){
	 	
	 	/*if(Globals.g_stringActiveRRs[i] == NO_NOTE)
	 		StringRRLabel[i].set("text", "Not Playing");
	 	else
	 	{
	 	//	StringRRLabel[i].set("text", Globals.g_stringActiveRRs[i]);
	 	}*/
	 	

 	}
 	
 
 }
 
 
 
 
 inline function hideAll()
 {
     for (var a = 0; a < NUMOFSTRINGS; a++)
         for (var b = 0; b < NOTESPERSTRING; b++){
             fretImages[a][b].set("visible", false);
             }
 }
 
 inline function hideString(stringNum){
 	for(var j = 0; j < NOTESPERSTRING; j++){
 		fretImages[stringNum][j].set("visible", false);
 	}
 }
 
 inline function cap(num, limit)
 {
 	 if(num > limit)
 	 {
 		 return limit;
 	 }else{
 		 return num;
 	 }
 }
 
 inline function keyswitchForceFret(notePlayed, velocity)
 {
 	local newFretPosition;
 
 	
 	//note to self: figure out how to get knobs to change text when given a keyswitch
 
 	if(notePlayed == FORCEFRETMODEKEYSWITCH)
 	{
 	Console.print("keyswitch for fret change is hit");
 	newFretPosition = velocity % 18;
 
 		HandPositionFretForceKnob.setValue(newFretPosition);
 		Globals.g_forcedHandPositionFret = newFretPosition;
 		Globals.g_handPositionFret = newFretPosition;
 		
 		
 	}else if(notePlayed == AUTOFRETMODEKEYSWITCH)
 	{
 	 Console.print("keyswitch for auto fret change is hit");
 
 		HandPositionFretForceKnob.setValue(-1);
 		Globals.g_forcedHandPositionFret = -1;
 		
 	}
 }
 
 const var FretBorderLow = Content.getComponent("FretBorderLow");
 
 const var FretBorderLowForced = Content.getComponent("FretBorderLowForced");
 
 FretBorderLowForced.set("visible", false);
 
 const var FretBorderHigh = Content.getComponent("FretBorderHigh");
 
 const var FretBorderHighForced = Content.getComponent("FretBorderHighForced");
 
 
 const var fretBorderCenterHW = 15;
 const var fretBorderCenterY = 23;
 
 const var FretBorderCenter = Content.getComponent("FretBorderCenter");
 
 const var FretBorderCenterForced = Content.getComponent("FretBorderCenterForced");
 
 FretBorderCenterForced.set("visible", false);
 
 FretBorderCenter.set("width", fretBorderCenterHW);
 FretBorderCenter.set("height", fretBorderCenterHW);
 FretBorderCenter.set("y", fretBorderCenterY);
 
 FretBorderCenterForced.set("width", fretBorderCenterHW);
 FretBorderCenterForced.set("height", fretBorderCenterHW);
 FretBorderCenterForced.set("y", fretBorderCenterY);
 
 
 
 
 const var StringForcePanel = Content.getComponent("StringForcePanel");
 
 const var ForceStringImages = [Content.getComponent("StringForceString1"),
                                Content.getComponent("StringForceString2"),
                                Content.getComponent("StringForceString3"),
                                Content.getComponent("StringForceString4"),
                                Content.getComponent("StringForceString5"),
                                Content.getComponent("StringForceString6")];

                                
 for( i in ForceStringImages){
 	i.set("visible", false);
 }
 
 
 const var ArticulationPlayingLabel = Content.getComponent("ArticulationPlayingLabel");
 
 
 
 
 inline function capLow(lowLim, num){
 	if(num < lowLim){
 		return lowLim;
 		}
 	else{
 		return num;
 		}
 }
 
 
 
 inline function moveFretBorder(fretPos){
 	//implement the different positions for when you go to melody fretting mode so like for melody mode make sure you the span of the lowBorder and the highBorder is greater to a higher fret
 	local lowFret;
 	local highFret;
 	local distBetweenFrets;
 	local posOfCenter;
 	
 	if(fretPos == 1)
 	{
 		lowFret = cap(0, 2);
 	}
 	else
 	{
 		lowFret = capLow(0, fretPos);
 	}
 		
 	if(Globals.g_frettingEngine == FrettingEngine.NATURAL || Globals.g_frettingEngine == FrettingEngine.CHORDS){
 	highFret = lowFret + 5;
 	}else if(Globals.g_frettingEngine == FrettingEngine.MELODY){
 	// make this match the fretSpaceToChange in melodyFretting in NoteEngines.js
	 highFret = lowFret + 10;
 	}
 	
 	highFret = cap(highFret, xPosOfFretBorder.length - 1);
 	
 	distBetweenFrets = xPosOfFretBorder[highFret] - xPosOfFretBorder[lowFret];
 	
 	posOfCenter = xPosOfFretBorder[lowFret] + (distBetweenFrets/2);
 
 	if(Globals.g_forcedHandPositionFret != -1)
 	{
 		FretBorderLowForced.set("visible", true);
 		FretBorderHighForced.set("visible", true);
 		FretBorderCenterForced.set("visible", true);
 	}
 	else
 	{
 		FretBorderLowForced.set("visible", false);
 		FretBorderHighForced.set("visible", false);
 		FretBorderCenterForced.set("visible", false);
 	}
 
 
 	FretBorderLow.set("x", xPosOfFretBorder[lowFret]);
 	FretBorderLowForced.set("x", xPosOfFretBorder[lowFret]);
 	FretBorderHigh.set("x", xPosOfFretBorder[highFret]);
 	FretBorderHighForced.set("x", xPosOfFretBorder[highFret]);
 	FretBorderCenter.set("x", posOfCenter);
 	FretBorderCenterForced.set("x", posOfCenter);
 	
 	
 	
 	
 		
 }
 
 
 inline function moveForceString(stringToForce){
 	local whatToForce;
 
 	for(image in ForceStringImages){
 		image.set("visible", false);
 	}
 
 	if(stringToForce != -1){
 	//	whatToForce = ForceStringImages[stringToForce];
 	
 	//	whatToForce.set("visible", true);
 	}
 }
 
 
 
 // initializing DSP FX GUI
 
const var IRMatchGuitarsConv = Synth.getEffect("IRMatchGuitarsConv");
const var IRMatchGuitarsConvSample = Synth.getAudioSampleProcessor("IRMatchGuitarsConv");

const var ConvolutionReverb1 = Synth.getEffect("ConvolutionReverb1");
const var ConvolutionReverb1Sample = Synth.getAudioSampleProcessor("ConvolutionReverb1");

const var cmbIr = Content.getComponent("cmbIr");
const var irs = Engine.loadAudioFilesIntoPool();

// Define the specific folder name you want to target inside AudioFiles
const var targetFolder = "GuitarMorphIRs"; 

// Create an array to hold only the paths belonging to that folder
const var filteredIrs = [];
const var displayNames = [];


// Loop through all pool files and filter them
for (var i = 0; i < irs.length; i++)
{
    if (irs[i].contains(targetFolder) && !irs[i].contains("xfade"))
    {
        filteredIrs.push(irs[i]);
        
        // Strip project prefix, extension, and folder structure
        var cleanName = irs[i].replace("{PROJECT_FOLDER}", "").replace(".wav", "").split("/").pop();
        displayNames.push(cleanName);
    }
}



inline function oncmbIrControl(component, value)
{
    if (value > 0) {
        // Target the file using the filtered array index
        IRMatchGuitarsConvSample.setFile(filteredIrs[value - 1]);
    }
};

if (isDefined(cmbIr)) { 
	cmbIr.set("items", displayNames.join("\n"));
    cmbIr.setControlCallback(oncmbIrControl); 
}
 

 
 
 
 
 const var IRMixKnob = Content.getComponent("IRMixKnob");
 
 inline function onIRMixKnobControl(component, value)
 {
 	local dryLinear = Math.cos(Math.PI * value / 2);
 	local wetLinear = Math.sin(Math.PI * value / 2);
 	
 		// noticing a boost in the middle position. This'll hopefully reduce that
 		local centerComp = 1.0 - 0.2 * Math.sin(Math.PI * value);
 		dryLinear *= centerComp;
 		wetLinear *= centerComp;
 		
 		 
 	
 	local dryGain = 20 * Math.log10(dryLinear);
 	local wetGain = 20 * Math.log10(wetLinear);
 	
 	  
 	
 		dryGain = dryGain - 6 ;
 	ConvolutionReverb1.setAttribute(ConvolutionReverb1.DryGain, dryGain);
 	ConvolutionReverb1.setAttribute(ConvolutionReverb1.WetGain, wetGain);
 };
 
 Content.getComponent("IRMixKnob").setControlCallback(onIRMixKnobControl);
 
 
 
 inline function onGuitarMorphKnobControl(component, value)
 {
 	local dryLinear = Math.cos(Math.PI * value / 2);
 	local wetLinear = Math.sin(Math.PI * value / 2);
 	
 		// noticing a boost in the middle position. This'll hopefully reduce that
 		local centerComp = 1.0 - 0.2 * Math.sin(Math.PI * value);
 		dryLinear *= centerComp;
 		wetLinear *= centerComp;
 		
 		 
 	
 	local dryGain = 20 * Math.log10(dryLinear);
 	local wetGain = 20 * Math.log10(wetLinear);
 	
 	  
 	
 		dryGain = dryGain - 6 ;
 	IRMatchGuitarsConv.setAttribute(IRMatchGuitarsConv.DryGain, dryGain);
 	IRMatchGuitarsConv.setAttribute(IRMatchGuitarsConv.WetGain, wetGain);
 };
 
 Content.getComponent("GuitarMorphKnob").setControlCallback(onGuitarMorphKnobControl);

// ==============================================================================
// Neck Pickup Emulation Comb Filter Controls
// ==============================================================================

const var NeckPickupXFadeKnob = Content.getComponent("NeckPickupXFadeKnob");
const var NeckPositionKnob = Content.getComponent("NeckPositionKnob");
const var NeckCombDepthKnob = Content.getComponent("NeckCombDepthKnob");
const var NeckBodyKnob = Content.getComponent("NeckBodyKnob");
const var NeckToneKnob = Content.getComponent("NeckToneKnob");
const var NeckBiteCutKnob = Content.getComponent("NeckBiteCutKnob");
const var NeckResonanceKnob = Content.getComponent("NeckResonanceKnob");
const var NeckGainKnob = Content.getComponent("NeckGainKnob");

const var neckPickupFX = [
	Synth.getEffect("LeftString8NeckPickup"),
	Synth.getEffect("LeftString8SusRelSamplerNeckPickup"),
	Synth.getEffect("LeftString7NeckPickup"),
	Synth.getEffect("LeftString7SusRelSamplerNeckPickup"),
	Synth.getEffect("LeftString6NeckPickup"),
	Synth.getEffect("LeftString6SusRelSamplerNeckPickup"),
	Synth.getEffect("LeftString5NeckPickup"),
	Synth.getEffect("LeftString5SusRelSamplerNeckPickup"),
	Synth.getEffect("LeftString4NeckPickup"),
	Synth.getEffect("LeftString4SusRelSamplerNeckPickup"),
	Synth.getEffect("LeftString3NeckPickup"),
	Synth.getEffect("LeftString3SusRelSamplerNeckPickup"),
	Synth.getEffect("LeftString2NeckPickup"),
	Synth.getEffect("LeftString2SusRelSamplerNeckPickup"),
	Synth.getEffect("LeftString1NeckPickup"),
	Synth.getEffect("LeftString1SusRelSamplerNeckPickup"),
	Synth.getEffect("LeftString8MuteSamplerNeckPickup"),
	Synth.getEffect("LeftString8MuteRelSamplerNeckPickup"),
	Synth.getEffect("LeftString7MuteSamplerNeckPickup"),
	Synth.getEffect("LeftString7MuteRelSamplerNeckPickup"),
	Synth.getEffect("LeftString6MuteSamplerNeckPickup"),
	Synth.getEffect("LeftString6MuteRelSamplerNeckPickup"),
	Synth.getEffect("LeftString5MuteSamplerNeckPickup"),
	Synth.getEffect("LeftString5MuteRelSamplerNeckPickup"),
	Synth.getEffect("LeftString4MuteSamplerNeckPickup"),
	Synth.getEffect("LeftString4MuteRelSamplerNeckPickup"),
	Synth.getEffect("LeftString3MuteSamplerNeckPickup"),
	Synth.getEffect("LeftString3MuteRelSamplerNeckPickup"),
	Synth.getEffect("LeftString2MuteSamplerNeckPickup"),
	Synth.getEffect("LeftString2MuteRelSamplerNeckPickup"),
	Synth.getEffect("LeftString1MuteSamplerNeckPickup"),
	Synth.getEffect("LeftString1MuteRelSamplerNeckPickup"),
	Synth.getEffect("LeftTsString8TremoloSamplerNeckPickup"),
	Synth.getEffect("LeftTsString7TremoloSamplerNeckPickup"),
	Synth.getEffect("LeftTsString6TremoloSamplerNeckPickup"),
	Synth.getEffect("LeftTsString5TremoloSamplerNeckPickup"),
	Synth.getEffect("LeftTsString4TremoloSamplerNeckPickup"),
	Synth.getEffect("LeftTsString3TremoloSamplerNeckPickup"),
	Synth.getEffect("LeftTsString2TremoloSamplerNeckPickup"),
	Synth.getEffect("LeftTsString1TremoloSamplerNeckPickup"),
	Synth.getEffect("LeftNonTsString8TremoloSamplerNeckPickup"),
	Synth.getEffect("LeftNonTsString7TremoloSamplerNeckPickup"),
	Synth.getEffect("LeftNonTsString6TremoloSamplerNeckPickup"),
	Synth.getEffect("LeftNonTsString5TremoloSamplerNeckPickup"),
	Synth.getEffect("LeftNonTsString4TremoloSamplerNeckPickup"),
	Synth.getEffect("LeftNonTsString3TremoloSamplerNeckPickup"),
	Synth.getEffect("LeftNonTsString2TremoloSamplerNeckPickup"),
	Synth.getEffect("LeftNonTsString1TremoloSamplerNeckPickup"),
	Synth.getEffect("LeftString8HarmonicSamplerNeckPickup"),
	Synth.getEffect("LeftString7HarmonicSamplerNeckPickup"),
	Synth.getEffect("LeftString6HarmonicSamplerNeckPickup"),
	Synth.getEffect("LeftString5HarmonicSamplerNeckPickup"),
	Synth.getEffect("LeftString4HarmonicSamplerNeckPickup"),
	Synth.getEffect("LeftString3HarmonicSamplerNeckPickup"),
	Synth.getEffect("LeftString2HarmonicSamplerNeckPickup"),
	Synth.getEffect("LeftString1HarmonicSamplerNeckPickup"),
	Synth.getEffect("LeftString8PowerChordSusSamplerNeckPickup"),
	Synth.getEffect("LeftString8PowerChordSusRelSamplerNeckPickup"),
	Synth.getEffect("LeftString7PowerChordSusSamplerNeckPickup"),
	Synth.getEffect("LeftString7PowerChordSusRelSamplerNeckPickup"),
	Synth.getEffect("LeftString6PowerChordSusSamplerNeckPickup"),
	Synth.getEffect("LeftString6PowerChordSusRelSamplerNeckPickup"),
	Synth.getEffect("LeftString5PowerChordSusSamplerNeckPickup"),
	Synth.getEffect("LeftString5PowerChordSusRelSamplerNeckPickup"),
	Synth.getEffect("LeftString4PowerChordSusSamplerNeckPickup"),
	Synth.getEffect("LeftString4PowerChordSusRelSamplerNeckPickup"),
	Synth.getEffect("LeftString3PowerChordSusSamplerNeckPickup"),
	Synth.getEffect("LeftString3PowerChordSusRelSamplerNeckPickup"),
	Synth.getEffect("LeftString2PowerChordSusSamplerNeckPickup"),
	Synth.getEffect("LeftString2PowerChordSusRelSamplerNeckPickup"),
	Synth.getEffect("LeftString1PowerChordSusSamplerNeckPickup"),
	Synth.getEffect("LeftString1PowerChordSusRelSamplerNeckPickup"),
	Synth.getEffect("LeftString8PowerChordMuteSamplerNeckPickup"),
	Synth.getEffect("LeftString8PowerChordMuteRelSamplerNeckPickup"),
	Synth.getEffect("LeftString7PowerChordMuteSamplerNeckPickup"),
	Synth.getEffect("LeftString7PowerChordMuteRelSamplerNeckPickup"),
	Synth.getEffect("LeftString6PowerChordMuteSamplerNeckPickup"),
	Synth.getEffect("LeftString6PowerChordMuteRelSamplerNeckPickup"),
	Synth.getEffect("LeftString5PowerChordMuteSamplerNeckPickup"),
	Synth.getEffect("LeftString5PowerChordMuteRelSamplerNeckPickup"),
	Synth.getEffect("LeftString4PowerChordMuteSamplerNeckPickup"),
	Synth.getEffect("LeftString4PowerChordMuteRelSamplerNeckPickup"),
	Synth.getEffect("LeftString3PowerChordMuteSamplerNeckPickup"),
	Synth.getEffect("LeftString3PowerChordMuteRelSamplerNeckPickup"),
	Synth.getEffect("LeftString2PowerChordMuteSamplerNeckPickup"),
	Synth.getEffect("LeftString2PowerChordMuteRelSamplerNeckPickup"),
	Synth.getEffect("LeftString1PowerChordMuteSamplerNeckPickup"),
	Synth.getEffect("LeftString1PowerChordMuteRelSamplerNeckPickup"),
	Synth.getEffect("LeftString8LegatoSamplerNeckPickup"),
	Synth.getEffect("LeftString8LegatoRelSamplerNeckPickup"),
	Synth.getEffect("LeftString7LegatoSamplerNeckPickup"),
	Synth.getEffect("LeftString7LegatoRelSamplerNeckPickup"),
	Synth.getEffect("LeftString6LegatoSamplerNeckPickup"),
	Synth.getEffect("LeftString6LegatoRelSamplerNeckPickup"),
	Synth.getEffect("LeftString5LegatoSamplerNeckPickup"),
	Synth.getEffect("LeftString5LegatoRelSamplerNeckPickup"),
	Synth.getEffect("LeftString4LegatoSamplerNeckPickup"),
	Synth.getEffect("LeftString4LegatoRelSamplerNeckPickup"),
	Synth.getEffect("LeftString3LegatoSamplerNeckPickup"),
	Synth.getEffect("LeftString3LegatoRelSamplerNeckPickup"),
	Synth.getEffect("LeftString2LegatoSamplerNeckPickup"),
	Synth.getEffect("LeftString2LegatoRelSamplerNeckPickup"),
	Synth.getEffect("LeftString1LegatoSamplerNeckPickup"),
	Synth.getEffect("LeftString1LegatoRelSamplerNeckPickup"),
	Synth.getEffect("RightString8NeckPickup"),
	Synth.getEffect("RightString8SusRelSamplerNeckPickup"),
	Synth.getEffect("RightString7NeckPickup"),
	Synth.getEffect("RightString7SusRelSamplerNeckPickup"),
	Synth.getEffect("RightString6NeckPickup"),
	Synth.getEffect("RightString6SusRelSamplerNeckPickup"),
	Synth.getEffect("RightString5NeckPickup"),
	Synth.getEffect("RightString5SusRelSamplerNeckPickup"),
	Synth.getEffect("RightString4NeckPickup"),
	Synth.getEffect("RightString4SusRelSamplerNeckPickup"),
	Synth.getEffect("RightString3NeckPickup"),
	Synth.getEffect("RightString3SusRelSamplerNeckPickup"),
	Synth.getEffect("RightString2NeckPickup"),
	Synth.getEffect("RightString2SusRelSamplerNeckPickup"),
	Synth.getEffect("RightString1NeckPickup"),
	Synth.getEffect("RightString1SusRelSamplerNeckPickup"),
	Synth.getEffect("RightString8MuteSamplerNeckPickup"),
	Synth.getEffect("RightString8MuteRelSamplerNeckPickup"),
	Synth.getEffect("RightString7MuteSamplerNeckPickup"),
	Synth.getEffect("RightString7MuteRelSamplerNeckPickup"),
	Synth.getEffect("RightString6MuteSamplerNeckPickup"),
	Synth.getEffect("RightString6MuteRelSamplerNeckPickup"),
	Synth.getEffect("RightString5MuteSamplerNeckPickup"),
	Synth.getEffect("RightString5MuteRelSamplerNeckPickup"),
	Synth.getEffect("RightString4MuteSamplerNeckPickup"),
	Synth.getEffect("RightString4MuteRelSamplerNeckPickup"),
	Synth.getEffect("RightString3MuteSamplerNeckPickup"),
	Synth.getEffect("RightString3MuteRelSamplerNeckPickup"),
	Synth.getEffect("RightString2MuteSamplerNeckPickup"),
	Synth.getEffect("RightString2MuteRelSamplerNeckPickup"),
	Synth.getEffect("RightString1MuteSamplerNeckPickup"),
	Synth.getEffect("RightString1MuteRelSamplerNeckPickup"),
	Synth.getEffect("RightTsString8TremoloSamplerNeckPickup"),
	Synth.getEffect("RightTsString7TremoloSamplerNeckPickup"),
	Synth.getEffect("RightTsString6TremoloSamplerNeckPickup"),
	Synth.getEffect("RightTsString5TremoloSamplerNeckPickup"),
	Synth.getEffect("RightTsString4TremoloSamplerNeckPickup"),
	Synth.getEffect("RightTsString3TremoloSamplerNeckPickup"),
	Synth.getEffect("RightTsString2TremoloSamplerNeckPickup"),
	Synth.getEffect("RightTsString1TremoloSamplerNeckPickup"),
	Synth.getEffect("RightNonTsString8TremoloSamplerNeckPickup"),
	Synth.getEffect("RightNonTsString7TremoloSamplerNeckPickup"),
	Synth.getEffect("RightNonTsString6TremoloSamplerNeckPickup"),
	Synth.getEffect("RightNonTsString5TremoloSamplerNeckPickup"),
	Synth.getEffect("RightNonTsString4TremoloSamplerNeckPickup"),
	Synth.getEffect("RightNonTsString3TremoloSamplerNeckPickup"),
	Synth.getEffect("RightNonTsString2TremoloSamplerNeckPickup"),
	Synth.getEffect("RightNonTsString1TremoloSamplerNeckPickup"),
	Synth.getEffect("RightString8HarmonicSamplerNeckPickup"),
	Synth.getEffect("RightString7HarmonicSamplerNeckPickup"),
	Synth.getEffect("RightString6HarmonicSamplerNeckPickup"),
	Synth.getEffect("RightString5HarmonicSamplerNeckPickup"),
	Synth.getEffect("RightString4HarmonicSamplerNeckPickup"),
	Synth.getEffect("RightString3HarmonicSamplerNeckPickup"),
	Synth.getEffect("RightString2HarmonicSamplerNeckPickup"),
	Synth.getEffect("RightString1HarmonicSamplerNeckPickup"),
	Synth.getEffect("RightString8PowerChordSusSamplerNeckPickup"),
	Synth.getEffect("RightString8PowerChordSusRelSamplerNeckPickup"),
	Synth.getEffect("RightString7PowerChordSusSamplerNeckPickup"),
	Synth.getEffect("RightString7PowerChordSusRelSamplerNeckPickup"),
	Synth.getEffect("RightString6PowerChordSusSamplerNeckPickup"),
	Synth.getEffect("RightString6PowerChordSusRelSamplerNeckPickup"),
	Synth.getEffect("RightString5PowerChordSusSamplerNeckPickup"),
	Synth.getEffect("RightString5PowerChordSusRelSamplerNeckPickup"),
	Synth.getEffect("RightString4PowerChordSusSamplerNeckPickup"),
	Synth.getEffect("RightString4PowerChordSusRelSamplerNeckPickup"),
	Synth.getEffect("RightString3PowerChordSusSamplerNeckPickup"),
	Synth.getEffect("RightString3PowerChordSusRelSamplerNeckPickup"),
	Synth.getEffect("RightString2PowerChordSusSamplerNeckPickup"),
	Synth.getEffect("RightString2PowerChordSusRelSamplerNeckPickup"),
	Synth.getEffect("RightString1PowerChordSusSamplerNeckPickup"),
	Synth.getEffect("RightString1PowerChordSusRelSamplerNeckPickup"),
	Synth.getEffect("RightString8PowerChordMuteSamplerNeckPickup"),
	Synth.getEffect("RightString8PowerChordMuteRelSamplerNeckPickup"),
	Synth.getEffect("RightString7PowerChordMuteSamplerNeckPickup"),
	Synth.getEffect("RightString7PowerChordMuteRelSamplerNeckPickup"),
	Synth.getEffect("RightString6PowerChordMuteSamplerNeckPickup"),
	Synth.getEffect("RightString6PowerChordMuteRelSamplerNeckPickup"),
	Synth.getEffect("RightString5PowerChordMuteSamplerNeckPickup"),
	Synth.getEffect("RightString5PowerChordMuteRelSamplerNeckPickup"),
	Synth.getEffect("RightString4PowerChordMuteSamplerNeckPickup"),
	Synth.getEffect("RightString4PowerChordMuteRelSamplerNeckPickup"),
	Synth.getEffect("RightString3PowerChordMuteSamplerNeckPickup"),
	Synth.getEffect("RightString3PowerChordMuteRelSamplerNeckPickup"),
	Synth.getEffect("RightString2PowerChordMuteSamplerNeckPickup"),
	Synth.getEffect("RightString2PowerChordMuteRelSamplerNeckPickup"),
	Synth.getEffect("RightString1PowerChordMuteSamplerNeckPickup"),
	Synth.getEffect("RightString1PowerChordMuteRelSamplerNeckPickup"),
	Synth.getEffect("RightString8LegatoSamplerNeckPickup"),
	Synth.getEffect("RightString8LegatoRelSamplerNeckPickup"),
	Synth.getEffect("RightString7LegatoSamplerNeckPickup"),
	Synth.getEffect("RightString7LegatoRelSamplerNeckPickup"),
	Synth.getEffect("RightString6LegatoSamplerNeckPickup"),
	Synth.getEffect("RightString6LegatoRelSamplerNeckPickup"),
	Synth.getEffect("RightString5LegatoSamplerNeckPickup"),
	Synth.getEffect("RightString5LegatoRelSamplerNeckPickup"),
	Synth.getEffect("RightString4LegatoSamplerNeckPickup"),
	Synth.getEffect("RightString4LegatoRelSamplerNeckPickup"),
	Synth.getEffect("RightString3LegatoSamplerNeckPickup"),
	Synth.getEffect("RightString3LegatoRelSamplerNeckPickup"),
	Synth.getEffect("RightString2LegatoSamplerNeckPickup"),
	Synth.getEffect("RightString2LegatoRelSamplerNeckPickup"),
	Synth.getEffect("RightString1LegatoSamplerNeckPickup"),
	Synth.getEffect("RightString1LegatoRelSamplerNeckPickup")
];

inline function onNeckPickupXFadeKnobControl(component, value)
{
	for (var i = 0; i < neckPickupFX.length; i++)
	{
		if (neckPickupFX[i])
			neckPickupFX[i].setAttribute(0, value);
	}
}
NeckPickupXFadeKnob.setControlCallback(onNeckPickupXFadeKnobControl);

inline function onNeckPositionKnobControl(component, value)
{
	for (var i = 0; i < neckPickupFX.length; i++)
	{
		if (neckPickupFX[i])
			neckPickupFX[i].setAttribute(3, value);
	}
}
NeckPositionKnob.setControlCallback(onNeckPositionKnobControl);

inline function onNeckCombDepthKnobControl(component, value)
{
	for (var i = 0; i < neckPickupFX.length; i++)
	{
		if (neckPickupFX[i])
			neckPickupFX[i].setAttribute(4, value);
	}
}
NeckCombDepthKnob.setControlCallback(onNeckCombDepthKnobControl);

inline function onNeckBodyKnobControl(component, value)
{
	for (var i = 0; i < neckPickupFX.length; i++)
	{
		if (neckPickupFX[i])
			neckPickupFX[i].setAttribute(5, value);
	}
}
NeckBodyKnob.setControlCallback(onNeckBodyKnobControl);

inline function onNeckToneKnobControl(component, value)
{
	for (var i = 0; i < neckPickupFX.length; i++)
	{
		if (neckPickupFX[i])
			neckPickupFX[i].setAttribute(6, value);
	}
}
NeckToneKnob.setControlCallback(onNeckToneKnobControl);

inline function onNeckBiteCutKnobControl(component, value)
{
	for (var i = 0; i < neckPickupFX.length; i++)
	{
		if (neckPickupFX[i])
			neckPickupFX[i].setAttribute(7, value);
	}
}
NeckBiteCutKnob.setControlCallback(onNeckBiteCutKnobControl);

inline function onNeckResonanceKnobControl(component, value)
{
	for (var i = 0; i < neckPickupFX.length; i++)
	{
		if (neckPickupFX[i])
			neckPickupFX[i].setAttribute(8, value);
	}
}
NeckResonanceKnob.setControlCallback(onNeckResonanceKnobControl);

inline function onNeckGainKnobControl(component, value)
{
	for (var i = 0; i < neckPickupFX.length; i++)
	{
		if (neckPickupFX[i])
			neckPickupFX[i].setAttribute(2, value);
	}
}
NeckGainKnob.setControlCallback(onNeckGainKnobControl);
 
 
 
 // setting up PB and Vibrato knobs
 
 
 // Probably only using this function to set smoothing times between stuff
 
 inline function copyModulatorParams(source, target)
 {
 	for(var j = 0; j < target.length; j++){
 
     for (i = 0; i < source.getNumAttributes(); i++)
     {
         target[j].setAttribute(i, source.getAttribute(i));
     }
     
     }
 };
 
 const var SourcePitchBendModulator = Synth.getModulator("SourcePitchBendModulator");
 
 const var PitchBendModulators = Synth.getAllModulators("PitchBendModulator");
 
 const var SourceVibratoLFOIntensityMod = Synth.getModulator("SourceVibratoLFOIntensityMod");
 
 const var VibratoLFOIntensityMods = Synth.getAllModulators("VibratoLFOIntensityMod");
 
 const var SourceVibratoLFOFreqMod = Synth.getModulator("SourceVibratoLFOFreqMod");
 
 const var VibratoLFOFreqMods = Synth.getAllModulators("VibratoLFOFreqMod")
 
 const var SourceSusRelAHDSR = Synth.getModulator("SourceSusRelAHDSR");
 const var SusRelAHDSR = Synth.getAllModulators("SusRelAHDSR");
 
 const var SourceMuteRelAHDSR = Synth.getModulator("SourceMuteRelAHDSR");
 const var MuteRelAHDSR = Synth.getAllModulators("MuteRelAHDSR");
 
 
const var PITCHBENDSMOOTHTIMEINDEX = 2;
inline function onPitchBendSmoothingKnobControl(component, value)
{
	

	SourcePitchBendModulator.setAttribute(PITCHBENDSMOOTHTIMEINDEX, value);
	for(var j = 0; j < PitchBendModulators.length; j++){
		PitchBendModulators[j].setAttribute(PITCHBENDSMOOTHTIMEINDEX, value);
	}
};

Content.getComponent("PitchBendSmoothingKnob").setControlCallback(onPitchBendSmoothingKnobControl);

const var SourceLegatoAHDSR = Synth.getModulator("SourceLegatoAHDSR");

const var LegatoAHDSR = Synth.getAllModulators("LegatoAHDSR");

const var SourceSusAHDSR = Synth.getModulator("SourceSusAHDSR");

const var AllSusAHDSR = Synth.getAllModulators("SusAHDSR");

copyModulatorParams(SourceSusAHDSR, AllSusAHDSR);


copyModulatorParams(SourceLegatoAHDSR, LegatoAHDSR);


 copyModulatorParams(SourceMuteRelAHDSR, MuteRelAHDSR);
 
 copyModulatorParams(SourceSusRelAHDSR, SusRelAHDSR);
 
 copyModulatorParams(SourcePitchBendModulator, PitchBendModulators);
 
 copyModulatorParams(SourceVibratoLFOIntensityMod, VibratoLFOIntensityMods);
 
 copyModulatorParams(SourceVibratoLFOFreqMod, VibratoLFOFreqMods);
 
 const var SourceVibratoLFO = Synth.getModulator("SourceVibratoLFO");
 
 const var VibratoLFOs = Synth.getAllModulators("VibratoLFO");
 
 inline function changePitchBendRange(range, PBModulators){
 	local PBModulator = PBModulators[0];
 
 	for(var i = 0; i < PBModulators.length; i++){
 		PBModulator = PBModulators[i];
 		PBModulator.setIntensity(range);
 	}
 }
 
 // This doesn't work for some reason. Please fix it
 
 inline function changeVibratoDepth(depth, VibratoLFOMods){
 	local VibratoLFOMod = VibratoLFOMods[0];
 
 	for(i = 0; i < VibratoLFOMods.length; i++){
 		VibratoLFOMod = VibratoLFOMods[i];
 		VibratoLFOMod.setIntensity(depth);
 	}
 }
 
 
 
 inline function onPitchBendRangeKnobControl(component, value)
 {
 	SourcePitchBendModulator.setIntensity(value);
 	changePitchBendRange(value, PitchBendModulators);
 };
 
 Content.getComponent("PitchBendRangeKnob").setControlCallback(onPitchBendRangeKnobControl);
 
 
 copyModulatorParams(VibratoLFOs, SourceVibratoLFO);
 
 inline function onVibratoDepthKnobControl(component, value)
 {
 	//SourceVibratoLFO.setIntensity(value);
 	SourceVibratoLFO.setIntensity(value);
 	changeVibratoDepth(value, VibratoLFOs);
 };
 
 Content.getComponent("VibratoDepthKnob").setControlCallback(onVibratoDepthKnobControl);
 
 
 // setting up articulations page
 
 const var SampleAHDSR = Synth.getModulator("SusAHDSR");
 
 namespace AHDSRIndices
 {
 	const var attack = 0;
 	const var decay = 1;
 	const var sustain = 2;
 	const var release = 3;
 }
 
 const var AHDSRAttributes = [0, 0, 0, 0];
 
 AHDSRAttributes[AHDSRIndices.attack] = SampleAHDSR.Attack;
 AHDSRAttributes[AHDSRIndices.decay] = SampleAHDSR.Decay;
 AHDSRAttributes[AHDSRIndices.sustain] = SampleAHDSR.Sustain;
 AHDSRAttributes[AHDSRIndices.release] = SampleAHDSR.Release;
 
 
 const var SustainAHDSRKnobs = [Content.getComponent("SustainModulatorsAttack"),
                                Content.getComponent("SustainModulatorsDecay"),
                                Content.getComponent("SustainModulatorsSustain"),
                                Content.getComponent("SustainModulatorsRelease")];
 
const var SusAHDSRModulators = Synth.getAllModulators("SusAHDSR");
 
const var SusVelToVolModulators = Synth.getAllModulators("SusVelModulator");
 
 
 
 inline function onSustainVelToVolModulatorKnobControl(component, value)
 {


 	for(i = 0; i < SusVelToVolModulators.length; i++)
 		SusVelToVolModulators[i].setIntensity(value);
 };
 
 Content.getComponent("SustainVelToVolModulatorKnob").setControlCallback(onSustainVelToVolModulatorKnobControl);
 
 
 const var RightSusGain = Synth.getEffect("RightSusGain");
 const var LeftSusGain = Synth.getEffect("LeftSusGain");
 
 inline function onSustainModulatorsVolumeControl(component, value)
 {
 	RightSusGain.setAttribute(RightSusGain.Gain, value);
 	LeftSusGain.setAttribute(LeftSusGain.Gain, value);
 };
 
 Content.getComponent("SustainModulatorsVolume").setControlCallback(onSustainModulatorsVolumeControl);
 
 
 inline function onSustainAHDSRControl(component, value)
 {
     for (var k = 0; k < SustainAHDSRKnobs.length; k++)
     {
         if (SustainAHDSRKnobs[k] == component)
         {
             for (var j = 0; j < SusAHDSRModulators.length; j++)
                 SusAHDSRModulators[j].setAttribute(AHDSRAttributes[k], value);
             return;
         }
     }
 }
 
 for (i = 0; i < SustainAHDSRKnobs.length; i++)
     SustainAHDSRKnobs[i].setControlCallback(onSustainAHDSRControl);
     
  
     
 for(i = 0; i < SustainAHDSRModulators.length; i++){
 	SustainAHDSRModulators[i].setAttribute(SampleAHDSR.AttackCurve, 0.5);
 	SustainAHDSRModulators[i].setAttribute(SampleAHDSR.DecayCurve, 0.5);
 }
 
 
 const var MuteAHDSRKnobs = [Content.getComponent("MuteModulatorsAttack"),
                             Content.getComponent("MuteModulatorsDecay"),
                             Content.getComponent("MuteModulatorsMute"),
                             Content.getComponent("MuteModulatorsRelease")];
 
 
 const var MuteAHDSRModulators = Synth.getAllModulators("MuteAHDSR");
 
 const var MuteVelToVolModulators = Synth.getAllModulators("MuteVelModulator");
  
  
  
  inline function onMuteVelToVolModulatorKnobControl(component, value)
  {
 
 
  	for(i = 0; i < MuteVelToVolModulators.length; i++)
  		MuteVelToVolModulators[i].setIntensity(value);
  };
  
  Content.getComponent("MuteVelToVolModulatorKnob").setControlCallback(onMuteVelToVolModulatorKnobControl);
 
 const var RightMuteGain = Synth.getEffect("RightMuteGain");
 const var LeftMuteGain = Synth.getEffect("LeftMuteGain");
 
 inline function onMuteModulatorsVolumeControl(component, value)
 {
 	RightMuteGain.setAttribute(RightMuteGain.Gain, value);
 	LeftMuteGain.setAttribute(LeftMuteGain.Gain, value);
 };
 
 Content.getComponent("MuteModulatorsVolume").setControlCallback(onMuteModulatorsVolumeControl);
 
 
 inline function onMuteAHDSRControl(component, value)
 {
     for (var k = 0; k < MuteAHDSRKnobs.length; k++)
     {
         if (MuteAHDSRKnobs[k] == component)
         {
             for (var j = 0; j < MuteAHDSRModulators.length; j++)
                 MuteAHDSRModulators[j].setAttribute(AHDSRAttributes[k], value);
             return;
         }
     }
 }
 
 for (i = 0; i < MuteAHDSRKnobs.length; i++)
     MuteAHDSRKnobs[i].setControlCallback(onMuteAHDSRControl);
 
 
 
 const var HarmonicAHDSRKnobs = [Content.getComponent("HarmonicModulatorsAttack"),
                             Content.getComponent("HarmonicModulatorsDecay"),
                             Content.getComponent("HarmonicModulatorsHarmonic"),
                             Content.getComponent("HarmonicModulatorsRelease")];
 
 const var RightHarmonicGain = Synth.getEffect("RightHarmonicGain");
 const var LeftHarmonicGain = Synth.getEffect("LeftHarmonicGain");
 
 inline function onHarmonicModulatorsVolumeControl(component, value)
 {
 	RightHarmonicGain.setAttribute(RightHarmonicGain.Gain, value);
 	LeftHarmonicGain.setAttribute(LeftHarmonicGain.Gain, value);
 };
 
 const var HarmonicVelToVolModulators = Synth.getAllModulators("HarmonicVelModulator");
  
  
  
  inline function onHarmonicVelToVolModulatorKnobControl(component, value)
  {
 
 
  	for(i = 0; i < HarmonicVelToVolModulators.length; i++)
  		HarmonicVelToVolModulators[i].setIntensity(value);
  };
  
  Content.getComponent("HarmonicVelToVolModulatorKnob").setControlCallback(onHarmonicVelToVolModulatorKnobControl);
 
 Content.getComponent("HarmonicModulatorsVolume").setControlCallback(onHarmonicModulatorsVolumeControl);
 
 inline function onHarmonicAHDSRControl(component, value)
 {
     for (var k = 0; k < HarmonicAHDSRKnobs.length; k++)
     {
         if (HarmonicAHDSRKnobs[k] == component)
         {
             for (var j = 0; j < HarmonicAHDSRModulators.length; j++)
                 HarmonicAHDSRModulators[j].setAttribute(AHDSRAttributes[k], value);
             return;
         }
     }
 }
 
 for (i = 0; i < HarmonicAHDSRKnobs.length; i++)
     HarmonicAHDSRKnobs[i].setControlCallback(onHarmonicAHDSRControl);
     
 
 for(i = 0; i < HarmonicAHDSRModulators.length; i++){
 	HarmonicAHDSRModulators[i].setAttribute(SampleAHDSR.AttackCurve, 0.5);
 	HarmonicAHDSRModulators[i].setAttribute(SampleAHDSR.DecayCurve, 0.5);
 }
 
 
 
     
  const var TremoloAHDSRKnobs = [Content.getComponent("TremoloModulatorsAttack"),
                              Content.getComponent("TremoloModulatorsDecay"),
                              Content.getComponent("TremoloModulatorsTremolo"),
                              Content.getComponent("TremoloModulatorsRelease")];
  
  
  const var TremoloAHDSRModulators = Synth.getAllModulators("TremoloAHDSR");
  
const var RightTremoloGain = Synth.getEffect("RightTremoloGain");
const var LeftTremoloGain = Synth.getEffect("LeftTremoloGain");

inline function onTremoloModulatorsVolumeControl(component, value)
{
	RightTremoloGain.setAttribute(RightTremoloGain.Gain, value);
	LeftTremoloGain.setAttribute(LeftTremoloGain.Gain, value);
};

Content.getComponent("TremoloModulatorsVolume").setControlCallback(onTremoloModulatorsVolumeControl);
  
const var TremoloVelToVolModulators = Synth.getAllModulators("TremoloVelModulator");
 
 
 
 inline function onTremoloVelToVolModulatorKnobControl(component, value)
 {


 	for(i = 0; i < TremoloVelToVolModulators.length; i++)
 		TremoloVelToVolModulators[i].setIntensity(value);
 };
 
 Content.getComponent("TremoloVelToVolModulatorKnob").setControlCallback(onTremoloVelToVolModulatorKnobControl);  
  
  inline function onTremoloAHDSRControl(component, value)
  {
      for (var k = 0; k < TremoloAHDSRKnobs.length; k++)
      {
          if (TremoloAHDSRKnobs[k] == component)
          {
              for (var j = 0; j < TremoloAHDSRModulators.length; j++)
                  TremoloAHDSRModulators[j].setAttribute(AHDSRAttributes[k], value);
              return;
          }
      }
  }
  
  for (i = 0; i < TremoloAHDSRKnobs.length; i++)
      TremoloAHDSRKnobs[i].setControlCallback(onTremoloAHDSRControl);
  
 for(i = 0; i < TremoloAHDSRModulators.length; i++){
 	TremoloAHDSRModulators[i].setAttribute(SampleAHDSR.AttackCurve, 0.5);
 	TremoloAHDSRModulators[i].setAttribute(SampleAHDSR.DecayCurve, 0.5);
 }
 
 
 
 inline function onTremoloTimestretchKnobControl(component, value)
 {
 	Globals.g_timeStretchRatio = value;
 };
 
 
 Content.getComponent("TremoloTimestretchKnob").setControlCallback(onTremoloTimestretchKnobControl);
 
 const var TremoloTimestretchKnob = Content.getComponent("TremoloTimestretchKnob");
 
 
 const var EnableTremStretchButton = Content.getComponent("EnableTremStretchButton");
 
 
 
 
 
 
 
 
 /*
 
 I keep crashing with this. Figure out if you want implementations of this another time
 
 inline function onEnableTremStretchButtonControl(component, value)
 {
 	if(value){
 		Globals.g_timeStretchRatio = timeStretchRatioBeforeDisabling;
 	}else{
 		
 		timeStretchRatioBeforeDisabling = Globals.g_timeStretchRatio;
 		Globals.g_timeStretchRatio = -1;
 	}
 };
 
 Content.getComponent("EnableTremStretchButton").setControlCallback(onEnableTremStretchButtonControl);
 
 
 */
 
 
 const var SFXAHDSRKnobs = [Content.getComponent("SFXModulatorsAttack"),
                             Content.getComponent("SFXModulatorsDecay"),
                             Content.getComponent("SFXModulatorsSFX"),
                             Content.getComponent("SFXModulatorsRelease")];
 
 
 const var SFXAHDSRModulators = Synth.getAllModulators("SFXAHDSR");
 
 
 inline function onSFXAHDSRControl(component, value)
 {
     for (var k = 0; k < SFXAHDSRKnobs.length; k++)
     {
         if (SFXAHDSRKnobs[k] == component)
         {
             for (var j = 0; j < SFXAHDSRModulators.length; j++)
                 SFXAHDSRModulators[j].setAttribute(AHDSRAttributes[k], value);
             return;
         }
     }
 }
 
 for (i = 0; i < SFXAHDSRKnobs.length; i++){
     SFXAHDSRKnobs[i].setControlCallback(onSFXAHDSRControl);
 }
 
 for(i = 0; i < SFXAHDSRModulators.length; i++){
 	SFXAHDSRModulators[i].setAttribute(SampleAHDSR.AttackCurve, 0.5);
 	SFXAHDSRModulators[i].setAttribute(SampleAHDSR.DecayCurve, 0.5);
 }
 
 
 const var SFXVelToVolModulators = Synth.getAllModulators("SFXVelModulator");
  
  
  
  inline function onSFXVelToVolModulatorKnobControl(component, value)
  {
 
 
  	for(i = 0; i < SFXVelToVolModulators.length; i++)
  		SFXVelToVolModulators[i].setIntensity(value);
  };
  
  Content.getComponent("SFXVelToVolModulatorKnob").setControlCallback(onSFXVelToVolModulatorKnobControl);
 
// setting up GUI to control the strumming engine

var controlStrumSpeedWithVel = false;

inline function onStrumSpeedKnobControl(component, value)
{
	if(!controlStrumSpeedWithVel){
		Globals.g_strumSpeed = value;
	}
};

Content.getComponent("StrumSpeedKnob").setControlCallback(onStrumSpeedKnobControl);

 
 
 inline function onEnableStrumSpeedWithVelBtnControl(component, value)
 {
 	controlStrumSpeedWithVel = value;
 	Console.print(value);
 };
 
 Content.getComponent("EnableStrumSpeedWithVelBtn").setControlCallback(onEnableStrumSpeedWithVelBtnControl);
 
 
 
 // setting up purging
 // wont seem to work no matter what I do so I won't use it yet
 // I can purge articulations from memory but I can't seem to get articulations back into playing
 
 /*
 
 const var purgeAttributeIndex = 12;
 
 
 
 // purges all the samples from samplers from RAM
 inline function purgeAllSamplersInArray(samplerArray){
 	local samplerToPurge;
 
 	for(i = 0; i < samplerArray.length; i++){
 		samplerToPurge = samplerArray[i];
 		samplerToPurge.setAttribute(purgeAttributeIndex, true);
 	}
 }
 
 // gets all the samples from samplers into RAM
 inline function loadAllSamplersInArray(samplerArray)
 {
     for (i = 0; i < samplerArray.length; i++)
     {
         samplerArray[i].setAttribute(12, 0);
         // Force samplemap reload after unpurge
         samplerArray[i].asSampler().loadSampleMap(samplerArray[i].asSampler().getCurrentSampleMapId());
     }
 }
 
 // Lazy load works like kontakt purge where everything is purged until it's played
 // not implemented yet
 inline function lazyLoadAllSamplersInArray(samplerArray){
 	local samplerToLoad;
 	
 	for(i = 0; i < samplerArray.length; i++){
 		samplerToLoad = samplerArray[i];
 		samplerToLoad.setAttribute(purgeAttributeIndex, false);
 	}
 
 }
 
 
 inline function purgeArticButtonFunction(value, articSamplerArray){
 
 	if(value == 1){
 		loadAllSamplersInArray(articSamplerArray);
 	}else if (value == 0){
 		purgeAllSamplersInArray(articSamplerArray);
 	}
 }
 
 // this helper function follows the assumption of samplers following the strings
 // and that the samplers follow convention of Left/RightString[Num][Artic]Sampler or String[Num][Artic]Sampler
 
 inline function createAllArticSamplerArray(articName, lowBound, highBound, hasDoubleTrack){
 	
 
 	local samplerArrayToReturn = [];
 	local samplerToPush;
 	local numOfSamplers = highBound - lowBound + 1;
 
 	if(hasDoubleTrack){
 		samplerArrayToReturn.reserve(numOfSamplers * 2);
 	}else{
 		samplerArrayToReturn.reserve(numOfSamplers);
 	}
 	
 	if(hasDoubleTrack){
 		for(i = lowBound; i <= highBound; i++){
 			samplerToPush = Synth.getSampler("LeftString" + i + articName + "Sampler");
 			samplerArrayToReturn.push(samplerToPush);
 			
 			samplerToPush = Synth.getSampler("RightString" + i + articName + "Sampler");
 			samplerArrayToReturn.push(samplerToPush);
 		}
 	}else{
 		for(i = lowBound; i <= highBound; i++){
 			samplerToPush = Synth.getSampler("String" + i + articName + "Sampler");
 		}
 	}
 	
 	return samplerArrayToReturn;
 	
 }
 
 
 
 inline function createAllArticSamplerArrayAsChildSynth(articName, lowBound, highBound, hasDoubleTrack)
 {
     local samplerArrayToReturn = [];
     local numOfSamplers = highBound - lowBound + 1;
     
     if (hasDoubleTrack)
         samplerArrayToReturn.reserve(numOfSamplers * 2);
     else
         samplerArrayToReturn.reserve(numOfSamplers);
     
     if (hasDoubleTrack)
     {
         for (i = lowBound; i <= highBound; i++)
         {
             samplerArrayToReturn.push(Synth.getChildSynth("LeftString" + i + articName + "Sampler"));
             samplerArrayToReturn.push(Synth.getChildSynth("RightString" + i + articName + "Sampler"));
         }
     }
     else
     {
         for (i = lowBound; i <= highBound; i++)
         {
             samplerArrayToReturn.push(Synth.getChildSynth("String" + i + articName + "Sampler"));
         }
     }
     
     return samplerArrayToReturn;
 }
 
 const var susSamplerName = "Sus";
 const var susSamplerLowestStringNum = 1;
 const var susSamplerHighestStringNum = NUMOFSTRINGS;
 const var susHasDoubleTrack = true;
 
 const var AllSusSamplers = createAllArticSamplerArrayAsChildSynth(susSamplerName, susSamplerLowestStringNum, susSamplerHighestStringNum, susHasDoubleTrack);
 
 
 inline function onPurgeSustainBtnControl(component, value)
 {
 	purgeArticButtonFunction(value, AllSusSamplers);
 };
 
 Content.getComponent("PurgeSustainBtn").setControlCallback(onPurgeSustainBtnControl);
 
 
 
 const var muteSamplerName = "Mute";
 const var muteSamplerLowestStringNum = 1;
 const var muteSamplerHighestStringNum = NUMOFSTRINGS;
 const var muteHasDoubleTrack = true;
 
 const var AllMuteSamplers = createAllArticSamplerArrayAsChildSynth(muteSamplerName, muteSamplerLowestStringNum, muteSamplerHighestStringNum, muteHasDoubleTrack);
 
 
 inline function onPurgeMuteBtnControl(component, value)
 {
 	purgeArticButtonFunction(value, AllMuteSamplers);
 };
 
 Content.getComponent("PurgeMuteBtn").setControlCallback(onPurgeMuteBtnControl);
 
 
 
 const var harmonicSamplerName = "Harmonic";
 const var harmonicSamplerLowestStringNum = 1;
 const var harmonicSamplerHighestStringNum = NUMOFSTRINGS;
 const var harmonicHasDoubleTrack = true;
 
 const var AllHarmonicSamplers = createAllArticSamplerArrayAsChildSynth(harmonicSamplerName, harmonicSamplerLowestStringNum, harmonicSamplerHighestStringNum, harmonicHasDoubleTrack);
 
 
 inline function onPurgeHarmonicBtnControl(component, value)
 {
 	purgeArticButtonFunction(value, AllHarmonicSamplers);
 };
 
 Content.getComponent("PurgeHarmonicBtn").setControlCallback(onPurgeHarmonicBtnControl);
 
 
  
 const var tremoloSamplerName = "Tremolo";
 const var tremoloSamplerLowestStringNum = 1;
 const var tremoloSamplerHighestStringNum = NUMOFSTRINGS;
 const var tremoloHasDoubleTrack = true;
 
 const var AllTremoloSamplers = createAllArticSamplerArrayAsChildSynth(tremoloSamplerName, tremoloSamplerLowestStringNum, tremoloSamplerHighestStringNum, tremoloHasDoubleTrack);
 
 
 inline function onPurgeTremoloBtnControl(component, value)
 {
 	purgeArticButtonFunction(value, AllTremoloSamplers);
 };
 
 Content.getComponent("PurgeTremoloBtn").setControlCallback(onPurgeTremoloBtnControl);
 
 */
 
 /*
 const var allSFXSamplerNames = ["BackBodyHit"]
 AllSFXSamplers.reserve(AllLeftSFXSamplers.length + AllRightSFXSamplers);
 
 
 inline function onPurgeSFXBtnControl(component, value)
 {
 	purgeArticButtonFunction(value, AllSFXSamplers);
 };
 
 Content.getComponent("PurgeSFXBtn").setControlCallback(onPurgeSFXBtnControl);
  
  */
  
  
 // setting up the keyboard
 
 // reset the keyboard
 for(i = 0; i <= 127; i++){
 	Engine.setKeyColour(i, Colours.withAlpha(Colours.red, 0.0));
 }
 
 
 for(var i = LOWESTNOTE; i <= HIGHESTNOTE; i++){
 	Engine.setKeyColour(i, KeyboardColors.NOTES);
 }
 
 for(var i = FIRSTKEYSWITCH; i <= LASTKEYSWITCH; i++){
 	Engine.setKeyColour(i, KeyboardColors.KEYSWITCHES);
 }
 
 for(var i = FIRSTPERCUSSION; i <= LASTPERCUSSION; i++){
 	Engine.setKeyColour(i, KeyboardColors.PERCUSSION);
 }
 
for(var i = FrettingEngineKeySwitch.FIRSTENGINE; i <= FrettingEngineKeySwitch.LASTENGINE; i++){

	Engine.setKeyColour(i, KeyboardColors.FRETTINGENGINEKEYSWITCH);
}
 
 
 Engine.setKeyColour(LEGATOKEYSWITCHNOTE, KeyboardColors.LEGATO);
 Engine.setKeyColour(FORCEFRETMODEKEYSWITCH, KeyboardColors.FORCEFRETHAND);
 Engine.setKeyColour(AUTOFRETMODEKEYSWITCH, KeyboardColors.FORCEFRETHAND);
 Engine.setKeyColour(StrummingKeyswitches.downStrumKeyswitch, KeyboardColors.FULLSTRUMKEYSWITCHES);
 Engine.setKeyColour(StrummingKeyswitches.upStrumKeyswitch, KeyboardColors.FULLSTRUMKEYSWITCHES);
 
 for(i = StrummingKeyswitches.lowIndivStrumKeyswitch; i < StrummingKeyswitches.highIndivStrumKeyswitch; i++){
	 Engine.setKeyColour(i, KeyboardColors.FULLSTRUMKEYSWITCHES);
 }

 
 hideAll();
 
 
 function onNoteOn()
{
	

	

	local notePlayed = Message.getNoteNumber();
	local velocityPlayed = Message.getVelocity();
	local EngUpTime = Engine.getUptime();
	
	
	if(notePlayed == StrummingKeyswitches.downStrumKeyswitch || notePlayed == StrummingKeyswitches.upStrumKeyswitch){
		if(controlStrumSpeedWithVel){
			Globals.g_strumSpeed = velocityPlayed;
		}
	}
	

	
	
	changeFrettingEngine(notePlayed);
	
	keyswitchForceFret(notePlayed, velocityPlayed);
	
	moveForceString(Globals.g_forcedString);
	
	Synth.startTimer(0.02);
	

}
      function onNoteOff()
{
	


	Synth.startTimer(0.05);
}
 //const var MAX_BEND_PIXELS = 15;

function onController()
{
	local inChannel = Message.getChannel();
	local ccNum = Message.getControllerNumber();
	local ccVal = Message.getControllerValue();

	// Broadcast only to active guitar strings (1..NUMOFSTRINGS), skipping incoming channel to prevent event duplication & buffer overflow
	for (midiChannel = 1; midiChannel <= NUMOFSTRINGS; midiChannel++)
	{
		if (midiChannel != inChannel)
		{
			Synth.addController(midiChannel, ccNum, ccVal, 0);
		}
	}
}
 function onTimer()
{
	
	local keyTip = KeyboardTooltips.getHoveredTooltip();
	TooltipLabel.set("text", keyTip != "" ? keyTip : Content.getCurrentTooltip());

	local fretImgToControl = fretImages[StringType.STRING6][0];

	
	hideAll();
	
	for(var stringToCheck = 0; stringToCheck < NUMOFSTRINGS; stringToCheck++){
		if(Globals.g_stringNotes[stringToCheck] != NONOTE){

			fretImgToControl = fretImages[stringToCheck][Globals.g_stringNotes[stringToCheck] - OPENSTRINGNOTES[stringToCheck]];
			displayFret(fretImgToControl, stringToCheck);
		}
}
	
	
	
	if(Globals.g_handPositionFret == NO_FRET){
		handPositionFretLabel.set("text", "");
	}else{	
		handPositionFretLabel.set("text", Globals.g_handPositionFret);
	}
//	handPositionFretLabel.set("text", Globals.g_handPositionFret != -1 ? Globals.g_handPositionFret : "");
	
	
	if(Globals.g_forcedHandPositionFret != -1)
	{
		moveFretBorder(Globals.g_forcedHandPositionFret);
	
	}else
	{
		moveFretBorder(Globals.g_handPositionFret);
	}
	
	updateStringRRLabels();
	updateCurrArticPlayingLabel();
	
	TremoloTimestretchKnob.setValue(Globals.g_timeStretchRatio);
	
	
	
	
	
	
}
 function onControl(number, value)
{
	
}
 