package com.jobApplication.CompanyMS.comapny;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/companies")
public class CompanyController {
    @Autowired
    private CompanyService companyService;

    @GetMapping
    public ResponseEntity<List<Company>> getAllCompanies() {
        return ResponseEntity.ok(companyService.getAllComapnies());
    }
    @PutMapping("/{id}")
    public ResponseEntity<String> updateCompanies(@RequestBody Company company,
                                                  @PathVariable Long id){
        boolean updatedJob = companyService.updateCompany(company, id);
        if (updatedJob)
            return ResponseEntity.ok("Updated Successfully !!");
        return new ResponseEntity<>("Invalid Company ID!!",HttpStatus.NOT_FOUND);
    }
    @PostMapping
    public ResponseEntity<String> createCompany(@RequestBody Company company){
        companyService.createCompany(company);
        return new ResponseEntity<>("created successfully!!", HttpStatus.CREATED);
    }
    @DeleteMapping("/{id}")
    public ResponseEntity<String> deleteCompanyById(@PathVariable Long id){
        boolean deleted = companyService.deleteCompanyById(id);
        if (deleted)
            return ResponseEntity.ok("Deleted Successfully !!");
        return new ResponseEntity<>("Invalid id provided !!", HttpStatus.NOT_FOUND);
    }
    @GetMapping("/{id}")
    public ResponseEntity<Company> getCompanyById(@PathVariable Long id){
        Company company = companyService.getCompanyById(id);
        if (company!= null){
            return new ResponseEntity<>(company, HttpStatus.OK);
        }else {
            return new ResponseEntity<>(HttpStatus.NOT_FOUND);
        }
    }

}
