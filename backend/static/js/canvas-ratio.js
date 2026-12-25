/* Shared image-ratio policy for the two canvases. */
window.CanvasRatio = {
    nano(model){
        return /^(?:gemini-)?nano-banana-3-ext$/i.test(String(model || '').trim());
    },
    ratios:['1:1','2:3','3:2','3:4','4:3','4:5','5:4','9:16','16:9','21:9','1:4','4:1','1:8','8:1'],
    index(s){
        const i=Number(s.sourceRatioImageIndex);
        return Number.isSafeInteger(i) && i>=0 ? i : 0;
    },
    async read(s,refs,load){
        const i=this.index(s), ref=refs[i], label='适配图片 · 图'+(i+1);
        if(!ref?.url) throw Error(label+' 不存在，请重新选择参考图。');
        let w=Number(ref.natural_w), h=Number(ref.natural_h);
        if(!(w>0 && h>0)){
            try {
                const dims=await load(ref.url);
                w=Number(dims?.width ?? dims?.w);
                h=Number(dims?.height ?? dims?.h);
            } catch { w=0; }
        }
        if(!Number.isSafeInteger(w)||!Number.isSafeInteger(h)||w<=0||h<=0)
            throw Error(label+' 无法读取原图尺寸，请检查素材能否打开或重新选择。');
        let a=w,b=h;
        while(b) [a,b]=[b,a%b];
        return {customRatioWidth:String(w/a),customRatioHeight:String(h/a),customRatio:(w/a)+':'+(h/a)};
    },
    nanoParams(s,aliases,count=0){
        if(count>14) throw Error('Nano Banana 3 Ext 最多支持 14 张参考图。');
        const resolution=String(s.resolution || '1k').toLowerCase();
        if(!['1k','2k','4k','8k'].includes(resolution)) throw Error('Nano Banana 3 Ext 请使用 1K、2K、4K 或 8K，不能指定像素尺寸。');
        let ratio=aliases[s.ratio] || s.ratio || '1:1';
        if(['custom','source'].includes(ratio)) ratio=s.customRatio || [s.customRatioWidth,s.customRatioHeight].join(':');
        if(ratio!=='auto'){
            if(!/^\d+(\.\d+)?:\d+(\.\d+)?$/.test(ratio)) throw Error('请填写有效的宽高比例。');
            const number=x=>{const [w,h]=x.split(':').map(Number);return w/h;};
            const value=number(ratio);
            if(!Number.isFinite(value)||value<=0) throw Error('宽高比例须大于零。');
            const error=x=>Math.abs(value/number(x)-1);
            ratio=this.ratios.reduce((a,b)=>error(b)<error(a)?b:a);
        }
        return {size:ratio,aspect_ratio:ratio,resolution};
    }
};
