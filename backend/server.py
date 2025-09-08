from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
from datetime import datetime
from bson import ObjectId


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")


# MongoDB ObjectId converter for Pydantic v2
class PyObjectId(ObjectId):
    @classmethod
    def __get_validators__(cls):
        yield cls.validate

    @classmethod
    def validate(cls, v):
        if not ObjectId.is_valid(v):
            raise ValueError("Invalid objectid")
        return ObjectId(v)

    @classmethod
    def __get_pydantic_json_schema__(cls, field_schema):
        field_schema.update(type="string")
        return field_schema


# Client Models
class ClientBase(BaseModel):
    name: str
    phone: str
    address: str

class ClientCreate(ClientBase):
    pass

class Client(ClientBase):
    id: Optional[PyObjectId] = Field(default_factory=PyObjectId, alias="_id")
    created_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        allow_population_by_field_name = True
        arbitrary_types_allowed = True
        json_encoders = {ObjectId: str}


# Quotation Models
class QuotationBase(BaseModel):
    client_id: str
    client_name: str
    client_phone: str
    client_address: str
    dumpster_type: str  # 5m³, 7m³, 10m³
    value: float
    
class QuotationCreate(QuotationBase):
    pass

class Quotation(QuotationBase):
    id: Optional[PyObjectId] = Field(default_factory=PyObjectId, alias="_id")
    created_at: datetime = Field(default_factory=datetime.utcnow)
    quote_date: str = Field(default_factory=lambda: datetime.now().strftime("%d/%m/%Y"))

    class Config:
        allow_population_by_field_name = True
        arbitrary_types_allowed = True
        json_encoders = {ObjectId: str}


# Root endpoint
@api_router.get("/")
async def root():
    return {"message": "JCM Caçamba API - Sistema de Orçamentos"}


# Client endpoints
@api_router.post("/clients", response_model=Client)
async def create_client(client: ClientCreate):
    client_dict = client.dict()
    client_dict["created_at"] = datetime.utcnow()
    
    result = await db.clients.insert_one(client_dict)
    created_client = await db.clients.find_one({"_id": result.inserted_id})
    
    return Client(**created_client)

@api_router.get("/clients", response_model=List[Client])
async def get_clients():
    clients = await db.clients.find().sort("created_at", -1).to_list(1000)
    return [Client(**client) for client in clients]

@api_router.get("/clients/{client_id}", response_model=Client)
async def get_client(client_id: str):
    if not ObjectId.is_valid(client_id):
        raise HTTPException(status_code=400, detail="Invalid client ID")
    
    client = await db.clients.find_one({"_id": ObjectId(client_id)})
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    
    return Client(**client)

@api_router.put("/clients/{client_id}", response_model=Client)
async def update_client(client_id: str, client: ClientCreate):
    if not ObjectId.is_valid(client_id):
        raise HTTPException(status_code=400, detail="Invalid client ID")
    
    client_dict = client.dict()
    result = await db.clients.update_one(
        {"_id": ObjectId(client_id)}, 
        {"$set": client_dict}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Client not found")
    
    updated_client = await db.clients.find_one({"_id": ObjectId(client_id)})
    return Client(**updated_client)

@api_router.delete("/clients/{client_id}")
async def delete_client(client_id: str):
    if not ObjectId.is_valid(client_id):
        raise HTTPException(status_code=400, detail="Invalid client ID")
    
    result = await db.clients.delete_one({"_id": ObjectId(client_id)})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Client not found")
    
    return {"message": "Client deleted successfully"}


# Quotation endpoints
@api_router.post("/quotations", response_model=Quotation)
async def create_quotation(quotation: QuotationCreate):
    quotation_dict = quotation.dict()
    quotation_dict["created_at"] = datetime.utcnow()
    quotation_dict["quote_date"] = datetime.now().strftime("%d/%m/%Y")
    
    result = await db.quotations.insert_one(quotation_dict)
    created_quotation = await db.quotations.find_one({"_id": result.inserted_id})
    
    return Quotation(**created_quotation)

@api_router.get("/quotations", response_model=List[Quotation])
async def get_quotations():
    quotations = await db.quotations.find().sort("created_at", -1).to_list(1000)
    return [Quotation(**quotation) for quotation in quotations]

@api_router.get("/quotations/{quotation_id}", response_model=Quotation)
async def get_quotation(quotation_id: str):
    if not ObjectId.is_valid(quotation_id):
        raise HTTPException(status_code=400, detail="Invalid quotation ID")
    
    quotation = await db.quotations.find_one({"_id": ObjectId(quotation_id)})
    if not quotation:
        raise HTTPException(status_code=404, detail="Quotation not found")
    
    return Quotation(**quotation)

@api_router.put("/quotations/{quotation_id}", response_model=Quotation)
async def update_quotation(quotation_id: str, quotation: QuotationCreate):
    if not ObjectId.is_valid(quotation_id):
        raise HTTPException(status_code=400, detail="Invalid quotation ID")
    
    quotation_dict = quotation.dict()
    result = await db.quotations.update_one(
        {"_id": ObjectId(quotation_id)}, 
        {"$set": quotation_dict}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Quotation not found")
    
    updated_quotation = await db.quotations.find_one({"_id": ObjectId(quotation_id)})
    return Quotation(**updated_quotation)

@api_router.delete("/quotations/{quotation_id}")
async def delete_quotation(quotation_id: str):
    if not ObjectId.is_valid(quotation_id):
        raise HTTPException(status_code=400, detail="Invalid quotation ID")
    
    result = await db.quotations.delete_one({"_id": ObjectId(quotation_id)})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Quotation not found")
    
    return {"message": "Quotation deleted successfully"}

@api_router.get("/quotations/client/{client_id}", response_model=List[Quotation])
async def get_quotations_by_client(client_id: str):
    quotations = await db.quotations.find({"client_id": client_id}).sort("created_at", -1).to_list(1000)
    return [Quotation(**quotation) for quotation in quotations]


# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()