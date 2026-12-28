// Shared Muse controls. Keep these values separate from other models' settings.
window.MuseVideo = (() => {
    const modes = {auto:'自动识别',text_to_video:'文生视频',frame:'首帧',first_last:'首尾帧',reference:'全能参考',video_to_video:'视频转视频',edit:'视频编辑',extend:'视频续拍'};
    const ratios = ['auto','16:9','9:16','1:1','4:3','3:4','3:2','2:3','21:9'];
    const matches = (provider, model) => /^muse-video-(?:2-)?ext$/i.test(model) && isApimartProviderId(provider);
    function mount(root,s,smart,save){
        const panel=document.createElement('div');
        panel.className='muse-controls';
        panel.style.cssText='display:flex;flex-wrap:wrap;align-items:center;gap:6px;max-width:100%;min-width:0';
        root.append(panel);
        for(const type of ['mousedown','pointerdown','click','keydown']) panel.addEventListener(type,e=>e.stopPropagation());
        function select(key,label,options,fallback,tip){
            const el=document.createElement('select');
            el.className=smart?'smart-pill':'select-lite';
            el.style.cssText='width:auto;max-width:100%;cursor:pointer;color:inherit;font:inherit;font-size:12px';
            el.title=tip;
            el.setAttribute('aria-label',label);
            for(const [value,text] of Object.entries(options)){
                const opt=new Option(text,value);
                opt.style.cssText='background:var(--card,#fff);color:var(--text,#111)';
                el.add(opt);
            }
            el.value=s[key] ?? fallback;
            el.onchange=()=>{s[key]=el.value;save();};
            panel.append(el);
        }
        select('museMode','任务类型',modes,'auto','自动识别仅有图片时将第一张作为首帧。全能参考将图片用作参考素材。续拍只返回新增片段。');
        select('museDuration','时长',Object.fromEntries([['auto','自动时长'],...Array.from({length:27},(_,i)=>[String(i+4),(i+4)+' 秒'])]),'10','固定 4–30 秒，或交由模型决定。续拍时为新增时长。');
        select('museRatio','画幅',Object.fromEntries(ratios.map(r=>[r,r==='auto'?'自动比例':r])),'auto','自动比例在文生视频时为 16:9，带图时可跟随参考图。');
        select('museResolution','分辨率',{'720p':'720P',auto:'自动分辨率'},'720p','目标档为 720P，输出 MP4。');
        function toggle(key,label,tip,initial){
            const btn=document.createElement('button');
            btn.type='button';
            btn.className=smart?'smart-pill':'setting-check';
            btn.title=tip;
            function sync(){
                const enabled=s[key] ?? initial;
                btn.textContent=(enabled?'✓ ':'')+label;
                btn.setAttribute('aria-pressed',String(enabled));
                btn.classList.toggle('active',enabled);
            }
            btn.onclick=()=>{s[key]=!(s[key] ?? initial);sync();save();};
            sync();panel.append(btn);
        }
        toggle(smart?'videoGenerateAudio':'generateAudio','生成音频','关闭后输出无音轨 MP4，仍可使用音频参考。',true);
        toggle('museCheck','内容审核','提交前审核提示词和输入图片。',false);
        const docs=document.createElement('details');
        docs.style.cssText='max-width:100%;font-size:12px';
        docs.innerHTML='<summary style="cursor:pointer" title="最多 10 份，每份不超过 32 MiB">PDF 参考</summary><textarea rows="2" aria-label="PDF 参考链接" placeholder="公网 PDF 链接，每行一份" style="display:block;width:230px;max-width:100%;color:inherit;background:transparent"></textarea>';
        const input=docs.querySelector('textarea');
        input.value=s.museDocs || '';
        docs.open=!!input.value;
        input.oninput=()=>{s.museDocs=input.value;save();};
        panel.append(docs);
    }
    function payload(s,smart,images,videos,audios){
        if(images.length>20) throw Error('Muse 最多支持 20 张图片。');
        return {
            images:images.map(({url,name})=>({url,name})), videos,audios,
            generation_type:s.museMode || 'auto',document_urls:(s.museDocs || '').split(/\r?\n/).map(x=>x.trim()).filter(Boolean),
            duration:s.museDuration==='auto'?-1:Number(s.museDuration ?? 10),
            aspect_ratio:s.museRatio || 'auto',resolution:s.museResolution || '720p',
            generate_audio:(smart?s.videoGenerateAudio:s.generateAudio) ?? true,nsfw_check:!!s.museCheck,
            enhance_prompt:false,enable_upsample:false,watermark:false,camerafixed:false,multimodal:false,return_last_frame:false,trusted_asset:false
        };
    }
    return {matches,mount,payload};
})();
