import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SuiteDetailComponent } from './suite-detail.component';

describe('SuiteDetailComponent', () => {
  let component: SuiteDetailComponent;
  let fixture: ComponentFixture<SuiteDetailComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SuiteDetailComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SuiteDetailComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
