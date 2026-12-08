window.SeedanceFlashOptions = {
    defaults(s, hasVideo) {
        const auto = !!hasVideo && (s.videoFlashMode || 'auto') === 'auto';
        const aspect = s.videoAspect ?? s.aspectRatio;
        return {
            adaptive: auto && !s.flashAspectChosen && (!aspect || aspect === '16:9') && s.videoDurationMode !== 'manual',
            modelDuration: auto && !s.flashDurationChosen && (!s.videoDurationMode || s.videoDurationMode === 'auto')
        };
    },
    controls(s) {
        const seed = Number.isSafeInteger(s.videoFlashSeed) ? s.videoFlashSeed : '';
        return `<label class="setting-check video-inline-field">输出格式 <select aria-label="输出格式" data-flash-field="videoFlashFormat"><option value="mp4">MP4</option><option value="mov" ${s.videoFlashFormat==='mov'?'selected':''}>MOV</option></select></label>
        <label class="setting-check video-flash-check"><input type="checkbox" data-flash-field="videoFlashCheck" ${s.videoFlashCheck?'checked':''}><span class="check-dot" aria-hidden="true"></span>内容审核</label>
        <label class="setting-check video-flash-check"><input type="checkbox" data-flash-field="videoFlashSearch" ${s.videoFlashSearch?'checked':''}><span class="check-dot" aria-hidden="true"></span>联网搜索</label>
        <label class="setting-check video-inline-field">随机种子 <input type="number" step="1" placeholder="随机" data-flash-field="videoFlashSeed" value="${seed}"></label>`;
    },
    bind(root,s,save) {
        root.querySelectorAll('[data-flash-field]').forEach(input => {
            input.onchange = () => {
                if (!input.reportValidity()) return;
                s[input.dataset.flashField] = input.type==='checkbox' ? input.checked :
                    input.type==='number' ? (input.value==='' ? null : input.valueAsNumber) : input.value;
                save();
            };
        });
    },
    payload(s) {
        return {output_format:s.videoFlashFormat || 'mp4', nsfw_check:!!s.videoFlashCheck,
            web_search:!!s.videoFlashSearch, seed:s.videoFlashSeed ?? null};
    }
};
