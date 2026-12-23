window.SeedanceFlashOptions = {
    isFlash(model){
        return /^(?:doubao-)?seedance-2-[56]-flash$/i.test(String(model || '').trim());
    },
    resolutions(model){
        const choices = [['','默认 480P'], ['480p','480P'], ['720p','720P']];
        if(/^(?:doubao-)?seedance-2-6-flash$/i.test(String(model || '').trim())) choices.push(['1080p','1080P']);
        return choices;
    },
    searchReason(s, {images=[], videos=[], audios=[]}={}) {
        if(s.videoUseFrameRoles || s.useFrameRoles) return '首尾帧模式不能开启联网搜索，请切换到纯文本生成。';
        if(images.length || videos.length || audios.length)
            return '联网搜索仅支持纯文本生成，请先移除图片、视频和音频参考。';
        if((s.videoFlashMode || 'auto') !== 'auto')
            return '联网搜索仅支持纯文本生成，请切换到自动识别并移除参考素材。';
        return '';
    },
    syncH3(root,enabled,{images,videos,audios}){
        const button=root.querySelector('[data-video-toggle="useFrameRoles"],[data-toggle-param="videoUseFrameRoles"]');
        if(!button) return;
        const conflict=videos.length || audios.length || images.length>2;
        button.disabled=!!conflict && !enabled;
        button.title=conflict ? (enabled?'请关闭首尾帧，或移除冲突素材。':'首尾帧最多两张图，不能混用参考视频或音频。') : '';
        button.style.opacity=button.disabled?'0.55':'';
    },
    sync(root,s,refs,save,notify) {
        const control=root.querySelector('[data-flash-field="videoFlashSearch"],[data-toggle-param="videoFlashSearch"]');
        if(!control) return;
        const reason=this.searchReason(s,refs);
        const changed=!!reason && !!s.videoFlashSearch;
        if(changed) s.videoFlashSearch=false;
        const label=control.closest('label') || control;
        control.disabled=!!reason;
        control.title=label.title=reason || '使用联网搜索辅助纯文本生成';
        label.style.opacity=reason ? '0.55' : '';
        label.style.cursor=reason ? 'not-allowed' : '';
        if(control.type==='checkbox') control.checked=!!s.videoFlashSearch;
        else control.classList.toggle('active',!!s.videoFlashSearch);
        if(changed){
            save();
            notify('已自动关闭联网搜索。'+reason);
        }
    },
    validate(s,{images=[],videos=[],audios=[]},duration,resolution){
        const mode=s.videoFlashMode || 'auto';
        if(['edit','extend'].includes(mode) && !videos.length) throw Error('视频编辑或延长需要先添加参考视频。');
        if(mode==='reference' && !(images.length || videos.length || audios.length)) throw Error('参考生成需要至少一个参考素材。');
        if(images.length>10 || videos.length>5 || audios.length>5) throw Error('最多允许 10 张图片、5 个视频和 5 段音频。');
        const first=images.filter(i=>i.role==='first_frame').length;
        const last=images.filter(i=>i.role==='last_frame').length;
        if(first>1 || last>1 || (last && !first)) throw Error('首尾帧各最多一张，指定尾帧时请先添加首帧。');
        if(duration!==-1 && (!Number.isInteger(duration)||duration<4||duration>30)) throw Error('视频时长请选择自动或 4–30 秒。');
        const choices = this.resolutions(s.videoModel || s.model);
        if(resolution && !choices.some(([v])=>v===resolution.toLowerCase()))
            throw Error('当前模型仅支持 ' + choices.slice(1).map(([,label])=>label).join('、') + '。');
    },
    defaults(s, hasVideo) {
        const auto = !!hasVideo && (s.videoFlashMode || 'auto') === 'auto';
        const aspect = s.videoAspect ?? s.aspectRatio;
        return {
            adaptive: ['edit','extend'].includes(s.videoFlashMode) || (auto && !s.flashAspectChosen && (!aspect || aspect === '16:9') && s.videoDurationMode !== 'manual'),
            modelDuration: s.videoFlashMode==='edit' || (auto && !s.flashDurationChosen && (!s.videoDurationMode || s.videoDurationMode === 'auto'))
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
    payload(s,refs) {
        return {output_format:s.videoFlashFormat || 'mp4', nsfw_check:!!s.videoFlashCheck,
            web_search:!!s.videoFlashSearch && !this.searchReason(s,refs), seed:s.videoFlashSeed ?? null};
    }
};
