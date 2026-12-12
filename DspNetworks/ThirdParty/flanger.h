/*
    High-Quality Analog & Thru-Zero Flanger for Bonki Guitar
    Inspired by Julius O. Smith III / Faust flanger_mono & BBD Thru-Zero designs:
    - 4-point Catmull-Rom / cubic Hermite fractional delay interpolation
    - Mode 0: Classic Analog (warm BBD LPF in feedback)
    - Mode 1: Thru-Zero (matched dry delay offset so wet crosses zero relative delay)
    - Mode 2: Jet / Hollow (high-resonance stereo quadrature sweep with soft tanh limiting)
*/

#pragma once
#include <JuceHeader.h>
#include <vector>
#include <cmath>
#include <algorithm>

namespace project
{
using namespace juce;
using namespace hise;
using namespace scriptnode;

template <int NV> struct flanger: public data::base
{
    SNEX_NODE(flanger);

    struct MetadataClass
    {
        SN_NODE_ID("flanger");
    };

    static constexpr bool isModNode() { return false; };
    static constexpr bool isPolyphonic() { return NV > 1; };
    static constexpr bool hasTail() { return true; };
    static constexpr bool isSuspendedOnSilence() { return false; };
    static constexpr int getFixChannelAmount() { return 2; };
    static constexpr int NumTables = 0;
    static constexpr int NumSliderPacks = 0;
    static constexpr int NumAudioFiles = 0;
    static constexpr int NumFilters = 0;
    static constexpr int NumDisplayBuffers = 0;

    int handleModulation(double& value) { return 0; }
    template <typename T> void processFrame(T& data) {}
    void handleHiseEvent(HiseEvent& e) {}
    void setExternalData(const ExternalData& data, int index) {}

    void prepare(PrepareSpecs specs)
    {
        sampleRate = static_cast<float>(specs.sampleRate > 0.0 ? specs.sampleRate : 44100.0);
        numChannels = juce::jlimit(1, 2, static_cast<int>(specs.numChannels));

        // Enough buffer for up to ~60ms at 192kHz
        bufferSize = static_cast<int>(std::ceil(sampleRate * 0.06)) + 16;
        for (int ch = 0; ch < 2; ++ch)
        {
            delayBuffer[ch].assign((size_t)bufferSize, 0.0f);
            dryBuffer[ch].assign((size_t)bufferSize, 0.0f);
            writeIdx[ch] = 0;
            fbState[ch] = 0.0f;
            lpfState[ch] = 0.0f;
        }

        rateSmoothed.reset(sampleRate, 0.02);
        depthSmoothed.reset(sampleRate, 0.02);
        manualSmoothed.reset(sampleRate, 0.02);
        feedbackSmoothed.reset(sampleRate, 0.02);
        mixSmoothed.reset(sampleRate, 0.02);

        rateSmoothed.setCurrentAndTargetValue(rate);
        depthSmoothed.setCurrentAndTargetValue(depth);
        manualSmoothed.setCurrentAndTargetValue(manualMs);
        feedbackSmoothed.setCurrentAndTargetValue(feedback);
        mixSmoothed.setCurrentAndTargetValue(mix);

        lfoPhase[0] = 0.0f;
        lfoPhase[1] = 0.25f; // 90 deg stereo spread
    }

    void reset()
    {
        for (int ch = 0; ch < 2; ++ch)
        {
            std::fill(delayBuffer[ch].begin(), delayBuffer[ch].end(), 0.0f);
            std::fill(dryBuffer[ch].begin(), dryBuffer[ch].end(), 0.0f);
            writeIdx[ch] = 0;
            fbState[ch] = 0.0f;
            lpfState[ch] = 0.0f;
        }
        lfoPhase[0] = 0.0f;
        lfoPhase[1] = 0.25f;
    }

    static inline float readCubic(const std::vector<float>& buf, int bufLen, int wIdx, float delaySamples)
    {
        float d = juce::jlimit(1.0f, static_cast<float>(bufLen - 4), delaySamples);
        float readPos = static_cast<float>(wIdx) - d;
        while (readPos < 0.0f) readPos += static_cast<float>(bufLen);
        while (readPos >= static_cast<float>(bufLen)) readPos -= static_cast<float>(bufLen);

        int i1 = static_cast<int>(readPos);
        float frac = readPos - static_cast<float>(i1);

        int i0 = (i1 - 1 + bufLen) % bufLen;
        int i2 = (i1 + 1) % bufLen;
        int i3 = (i1 + 2) % bufLen;

        float y0 = buf[(size_t)i0];
        float y1 = buf[(size_t)i1];
        float y2 = buf[(size_t)i2];
        float y3 = buf[(size_t)i3];

        // 4-point Catmull-Rom cubic interpolation
        float c0 = y1;
        float c1 = 0.5f * (y2 - y0);
        float c2 = y0 - 2.5f * y1 + 2.0f * y2 - 0.5f * y3;
        float c3 = 0.5f * (y3 - y0) + 1.5f * (y1 - y2);
        return ((c3 * frac + c2) * frac + c1) * frac + c0;
    }

    template <typename T> void process(T& data)
    {
        if (bufferSize <= 8) return;

        auto ptrs = data.getRawDataPointers();
        const int numSamples = data.getNumSamples();
        const int chCount = juce::jlimit(1, 2, data.getNumChannels());

        const float twoPi = MathConstants<float>::twoPi;
        const float lpfCoeff = std::exp(-twoPi * 6500.0f / sampleRate);

        for (int s = 0; s < numSamples; ++s)
        {
            const float curRate = rateSmoothed.getNextValue();
            const float curDepth = depthSmoothed.getNextValue();
            const float curManualMs = manualSmoothed.getNextValue();
            const float curFeedback = feedbackSmoothed.getNextValue();
            const float curMix = mixSmoothed.getNextValue();

            const float phaseInc = curRate / sampleRate;

            for (int ch = 0; ch < chCount; ++ch)
            {
                float in = ptrs[ch][s];

                // Smooth triangle-sine hybrid LFO for musical linear-like sweep with soft turnarounds
                float ph = lfoPhase[ch];
                float lfo = 0.5f - 0.5f * std::cos(ph * twoPi); // 0..1

                // Modulated delay range
                float wetDelayMs = 0.0f;
                float dryDelayMs = 0.0f;

                if (mode == 1) // Thru-Zero
                {
                    float spanMs = 4.0f * curDepth;
                    float centerMs = juce::jmax(2.2f, curManualMs);
                    dryDelayMs = centerMs;
                    wetDelayMs = centerMs + (lfo - 0.5f) * spanMs;
                }
                else // Classic Analog (0) & Jet (2)
                {
                    float maxSweepMs = (mode == 2) ? 6.5f : 8.5f;
                    wetDelayMs = curManualMs + lfo * curDepth * maxSweepMs;
                }

                float wetDelaySamples = wetDelayMs * 0.001f * sampleRate;
                float delayed = readCubic(delayBuffer[ch], bufferSize, writeIdx[ch], wetDelaySamples);

                // Warm BBD low-pass filtering + soft saturation on feedback
                lpfState[ch] = (1.0f - lpfCoeff) * delayed + lpfCoeff * lpfState[ch];
                float fbAmt = (mode == 2) ? juce::jlimit(-0.97f, 0.97f, curFeedback * 1.05f) : curFeedback;
                float fbSig = std::tanh((in + lpfState[ch] * fbAmt) * 0.85f) / 0.85f;

                delayBuffer[ch][(size_t)writeIdx[ch]] = fbSig;
                dryBuffer[ch][(size_t)writeIdx[ch]] = in;

                float dryOut = in;
                if (mode == 1 && dryDelayMs > 0.05f)
                    dryOut = readCubic(dryBuffer[ch], bufferSize, writeIdx[ch], dryDelayMs * 0.001f * sampleRate);

                // Thru-Zero phase inversion enhances the zero-crossing null
                float wetOut = (mode == 1) ? -delayed : delayed;
                ptrs[ch][s] = dryOut * (1.0f - curMix) + (dryOut * 0.5f + wetOut * 0.5f) * curMix * 1.414f;

                writeIdx[ch] = (writeIdx[ch] + 1) % bufferSize;
            }

            // Advance LFO phase once per frame
            lfoPhase[0] += phaseInc;
            if (lfoPhase[0] >= 1.0f) lfoPhase[0] -= 1.0f;
            lfoPhase[1] = lfoPhase[0] + 0.25f;
            if (lfoPhase[1] >= 1.0f) lfoPhase[1] -= 1.0f;
        }
    }

    template <int P> void setParameter(double v)
    {
        switch (P)
        {
        case 0: mode = static_cast<int>(std::round(v)); break;
        case 1: rate = static_cast<float>(v); rateSmoothed.setTargetValue(rate); break;
        case 2: depth = static_cast<float>(v); depthSmoothed.setTargetValue(depth); break;
        case 3: manualMs = static_cast<float>(v); manualSmoothed.setTargetValue(manualMs); break;
        case 4: feedback = static_cast<float>(v); feedbackSmoothed.setTargetValue(feedback); break;
        case 5: mix = static_cast<float>(v); mixSmoothed.setTargetValue(mix); break;
        }
    }

    void createParameters(ParameterDataList& data)
    {
        { parameter::data p("FlangerMode", { 0.0, 2.0 }); registerCallback<0>(p); p.setDefaultValue(0.0); data.add(std::move(p)); }
        { parameter::data p("FlangerRate", { 0.05, 10.0 }); registerCallback<1>(p); p.setDefaultValue(0.4); data.add(std::move(p)); }
        { parameter::data p("FlangerDepth", { 0.0, 1.0 }); registerCallback<2>(p); p.setDefaultValue(0.6); data.add(std::move(p)); }
        { parameter::data p("FlangerManual", { 0.2, 10.0 }); registerCallback<3>(p); p.setDefaultValue(2.0); data.add(std::move(p)); }
        { parameter::data p("FlangerFeedback", { -0.95, 0.95 }); registerCallback<4>(p); p.setDefaultValue(0.5); data.add(std::move(p)); }
        { parameter::data p("FlangerMix", { 0.0, 1.0 }); registerCallback<5>(p); p.setDefaultValue(0.5); data.add(std::move(p)); }
    }

private:
    float sampleRate = 44100.0f;
    int numChannels = 2;
    int bufferSize = 2646;

    int mode = 0; // 0 = Classic Analog, 1 = Thru-Zero, 2 = Jet
    float rate = 0.4f;
    float depth = 0.6f;
    float manualMs = 2.0f;
    float feedback = 0.5f;
    float mix = 0.5f;

    SmoothedValue<float> rateSmoothed, depthSmoothed, manualSmoothed, feedbackSmoothed, mixSmoothed;

    std::vector<float> delayBuffer[2];
    std::vector<float> dryBuffer[2];
    int writeIdx[2] = { 0, 0 };
    float fbState[2] = { 0.0f, 0.0f };
    float lpfState[2] = { 0.0f, 0.0f };
    float lfoPhase[2] = { 0.0f, 0.25f };
};
}
