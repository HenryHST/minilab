from fastapi import APIRouter

from app.api.v1 import auth_ha, lab, logs, me, restore, schedule, sms, workloads

api_router = APIRouter(prefix="/api/v1")
api_router.include_router(workloads.router, tags=["workloads"])
api_router.include_router(schedule.router, tags=["schedule"])
api_router.include_router(me.router, tags=["me"])
api_router.include_router(logs.router, tags=["logs"])
api_router.include_router(auth_ha.router, tags=["auth"])
api_router.include_router(restore.router, tags=["restore"])
api_router.include_router(sms.router, tags=["sms"])
api_router.include_router(lab.router, tags=["lab"])
