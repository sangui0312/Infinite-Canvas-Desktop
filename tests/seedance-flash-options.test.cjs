'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const window={};
vm.runInNewContext(fs.readFileSync('backend/static/js/seedance-flash-options.js','utf8'),{window});
const options=window.SeedanceFlashOptions;

test('reused settings and loop rounds filter search by the actual request',()=>{
    const saved=Object.freeze({videoFlashSearch:true,videoFlashCheck:true,videoFlashSeed:0});
    for(const key of ['images','videos','audios']){
        const payload=options.payload(saved,{[key]:[{}]});
        assert.equal(payload.web_search,false);
        assert.equal(payload.nsfw_check,true);
        assert.equal(payload.seed,0);
    }
    assert.equal(options.payload(saved,{}).web_search,true);
    for(const videoFlashMode of ['edit','extend','reference']){
        assert.equal(options.payload({...saved,videoFlashMode},{}).web_search,false);
    }
    for(const key of ['useFrameRoles','videoUseFrameRoles']){
        assert.equal(options.payload({...saved,[key]:true},{}).web_search,false);
    }
});

test('edit and extension keep user choices intact, reject missing media and invalid parameters',()=>{
    const edit={videoFlashMode:'edit',videoDurationMode:'manual',videoAspect:'9:16'};
    assert.equal(options.defaults(edit,true).modelDuration,true);
    assert.equal(options.defaults({...edit,videoFlashMode:'extend'},true).adaptive,true);
    assert.equal(options.defaults({...edit,videoFlashMode:'auto'},true).adaptive,false);
    assert.throws(()=>options.validate(edit,{},-1),/参考视频/);
    assert.throws(()=>options.validate({videoFlashMode:'reference'},{},5),/参考素材/);
    assert.throws(()=>options.validate({},{images:[{role:'last_frame'}]},5),/首帧/);
    assert.throws(()=>options.validate({},{videos:Array(6)},5),/最多/);
    assert.throws(()=>options.validate({}, {},31),/时长/);
    assert.throws(()=>options.validate({}, {},5,'1080p'),/720P/);
    options.validate(edit,{images:[{role:'first_frame'}],videos:['source']},-1,'720p');
});

test('both canvases offer 1080p only for APIMart Flash 2.6 and retain 480p default',()=>{
    for(const file of ['canvas.js','smart-canvas.js']){
        const src=fs.readFileSync('backend/static/js/'+file,'utf8');
        const ctx={SeedanceFlashOptions:options,isApimartProviderId:id=>id==='apimart'};
        for(const name of ['isApimartSeedanceFlash','videoResolutionOptions']){
            const start=src.indexOf('function '+name+'(');
            vm.runInNewContext(src.slice(start,src.indexOf('\nfunction ',start+1)),ctx);
        }
        for(const model of ['seedance-2-6-flash','doubao-seedance-2-6-flash']){
            assert.equal(ctx.isApimartSeedanceFlash('other',model),false);
            const items=ctx.videoResolutionOptions('apimart',model);
            assert.equal(items[0][1],'默认 480P');
            assert.deepEqual(Array.from(items,x=>x[0]),['','480p','720p','1080p']);
            const s=file==='canvas.js'?{model}:{videoModel:model};
            options.validate(s,{},30,'1080p');
            assert.throws(()=>options.validate(s,{},30,'4k'));
        }
        assert.throws(()=>options.validate({model:'seedance-2-5-flash'},{},5,'1080p'));
        assert.equal(ctx.isApimartSeedanceFlash('apimart','seedance-2-6'),false);
    }
});
