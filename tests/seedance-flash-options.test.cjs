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
